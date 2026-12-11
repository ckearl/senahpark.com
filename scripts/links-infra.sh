#!/usr/bin/env bash
# One-time AWS setup for senahpark.com/links.
#
#   scripts/links-infra.sh data   [--dry-run]   DynamoDB table + S3 media bucket (default profile is fine)
#   scripts/links-infra.sh access [--dry-run]   SES + IAM compute role + Amplify wiring (needs an admin profile)
#
# Safe to re-run: every step checks whether its resource already exists.
set -euo pipefail

REGION="us-west-2"
TABLE="senahpark-links"
BUCKET="senahpark-links-media"
APP_ID="d6zzdrt2r6jb8"
ZONE_ID="Z09367512MLY324J0OKJJ"
DOMAIN="senahpark.com"
ROLE="senahpark-amplify-compute"

CMD="${1:-}"
DRY=0
[[ "${2:-}" == "--dry-run" || "${1:-}" == "--dry-run" ]] && DRY=1

say() { printf '\033[35m✿\033[0m %s\n' "$*"; }
run() {
	if [[ $DRY == 1 ]]; then
		printf '  [dry-run] %s\n' "$*"
	else
		"$@" >/dev/null
	fi
}
aws_() { aws --region "$REGION" "$@"; }

cmd_data() {
	say "DynamoDB table $TABLE"
	if aws_ dynamodb describe-table --table-name "$TABLE" >/dev/null 2>&1; then
		say "  already exists"
	else
		run aws_ dynamodb create-table --table-name "$TABLE" \
			--attribute-definitions AttributeName=pk,AttributeType=S AttributeName=sk,AttributeType=S \
			--key-schema AttributeName=pk,KeyType=HASH AttributeName=sk,KeyType=RANGE \
			--billing-mode PAY_PER_REQUEST
		run aws_ dynamodb wait table-exists --table-name "$TABLE"
	fi
	local ttl
	ttl=$(aws_ dynamodb describe-time-to-live --table-name "$TABLE" --query 'TimeToLiveDescription.TimeToLiveStatus' --output text 2>/dev/null || echo NONE)
	if [[ "$ttl" == "ENABLED" || "$ttl" == "ENABLING" ]]; then
		say "  TTL already on"
	else
		run aws_ dynamodb update-time-to-live --table-name "$TABLE" \
			--time-to-live-specification Enabled=true,AttributeName=expiresAt
	fi

	say "S3 bucket $BUCKET"
	if aws_ s3api head-bucket --bucket "$BUCKET" >/dev/null 2>&1; then
		say "  already exists"
	else
		run aws_ s3api create-bucket --bucket "$BUCKET" --create-bucket-configuration LocationConstraint="$REGION"
	fi
	say "  public-access block: ACLs blocked, bucket policy allowed"
	run aws_ s3api put-public-access-block --bucket "$BUCKET" --public-access-block-configuration \
		BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=false,RestrictPublicBuckets=false
	say "  policy: public read on media/* only"
	run aws_ s3api put-bucket-policy --bucket "$BUCKET" --policy "$(cat <<JSON
{"Version":"2012-10-17","Statement":[{"Sid":"PublicReadMedia","Effect":"Allow","Principal":"*","Action":"s3:GetObject","Resource":"arn:aws:s3:::$BUCKET/media/*"}]}
JSON
)"
	say "  CORS for browser uploads"
	run aws_ s3api put-bucket-cors --bucket "$BUCKET" --cors-configuration "$(cat <<JSON
{"CORSRules":[{"AllowedOrigins":["https://senahpark.com","https://www.senahpark.com","https://prod.$APP_ID.amplifyapp.com","http://localhost:3000"],"AllowedMethods":["POST","GET"],"AllowedHeaders":["*"],"MaxAgeSeconds":3000}]}
JSON
)"
	say "data done. Seed with: npm run links:seed"
}

cmd_access() {
	if [[ $DRY == 0 && ( -z "${AWS_PROFILE:-}" || "${AWS_PROFILE}" == "default" ) ]]; then
		echo "access needs an admin profile (the default user can't touch IAM or SES):" >&2
		echo "  AWS_PROFILE=<admin-profile> SENAH_EMAIL=<her email> $0 access" >&2
		exit 1
	fi
	: "${SENAH_EMAIL:?set SENAH_EMAIL to the sign-in address for Senah}"
	command -v jq >/dev/null || { echo "needs jq (brew install jq)" >&2; exit 1; }
	local account
	account=$(aws sts get-caller-identity --query Account --output text)

	# 1. SES: send from senahpark.com, DKIM-signed
	say "SES sending identity $DOMAIN"
	if aws_ sesv2 get-email-identity --email-identity "$DOMAIN" >/dev/null 2>&1; then
		say "  already exists"
	else
		run aws_ sesv2 create-email-identity --email-identity "$DOMAIN"
	fi
	local tokens
	tokens=$(aws_ sesv2 get-email-identity --email-identity "$DOMAIN" --query 'DkimAttributes.Tokens' --output text 2>/dev/null || true)
	if [[ -n "$tokens" && "$tokens" != "None" ]]; then
		say "  DKIM records → Route 53"
		local changes=""
		for t in $tokens; do
			changes+="{\"Action\":\"UPSERT\",\"ResourceRecordSet\":{\"Name\":\"${t}._domainkey.${DOMAIN}\",\"Type\":\"CNAME\",\"TTL\":1800,\"ResourceRecords\":[{\"Value\":\"${t}.dkim.amazonses.com\"}]}},"
		done
		run aws route53 change-resource-record-sets --hosted-zone-id "$ZONE_ID" --change-batch "{\"Comment\":\"SES DKIM for links studio\",\"Changes\":[${changes%,}]}"
	else
		say "  [dry-run] DKIM CNAMEs get written once the identity exists"
	fi
	if ! aws route53 list-resource-record-sets --hosted-zone-id "$ZONE_ID" --query "ResourceRecordSets[?Name=='_dmarc.${DOMAIN}.']" --output text 2>/dev/null | grep -q DMARC; then
		say "  DMARC (p=none, monitoring only) so Gmail trusts the sign-in emails"
		run aws route53 change-resource-record-sets --hosted-zone-id "$ZONE_ID" --change-batch "{\"Changes\":[{\"Action\":\"CREATE\",\"ResourceRecordSet\":{\"Name\":\"_dmarc.${DOMAIN}\",\"Type\":\"TXT\",\"TTL\":3600,\"ResourceRecords\":[{\"Value\":\"\\\"v=DMARC1; p=none\\\"\"}]}}]}"
	fi

	# 2. SES sandbox only delivers to verified addresses
	for addr in "$SENAH_EMAIL" ${TOPH_EMAIL:-}; do
		say "SES recipient $addr"
		if aws_ sesv2 get-email-identity --email-identity "$addr" >/dev/null 2>&1; then
			say "  already verified (or pending)"
		else
			run aws_ sesv2 create-email-identity --email-identity "$addr"
			say "  → $addr gets a verification email from AWS — click it once."
		fi
	done

	# 3. a role the site's server code runs as (no keys anywhere)
	say "IAM role $ROLE"
	if aws iam get-role --role-name "$ROLE" >/dev/null 2>&1; then
		say "  already exists"
	else
		run aws iam create-role --role-name "$ROLE" --description "senahpark.com SSR: links studio data, media, sign-in email" \
			--assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"amplify.amazonaws.com"},"Action":"sts:AssumeRole"}]}'
	fi
	say "  least-privilege policy"
	run aws iam put-role-policy --role-name "$ROLE" --policy-name links-studio --policy-document "$(cat <<JSON
{"Version":"2012-10-17","Statement":[
 {"Sid":"Table","Effect":"Allow","Action":["dynamodb:GetItem","dynamodb:PutItem","dynamodb:UpdateItem","dynamodb:DeleteItem","dynamodb:Query","dynamodb:BatchGetItem"],"Resource":"arn:aws:dynamodb:$REGION:$account:table/$TABLE"},
 {"Sid":"Media","Effect":"Allow","Action":["s3:PutObject"],"Resource":"arn:aws:s3:::$BUCKET/media/*"},
 {"Sid":"SignInEmail","Effect":"Allow","Action":["ses:SendEmail"],"Resource":"arn:aws:ses:$REGION:$account:identity/*"}
]}
JSON
)"

	# 4. attach it to the Amplify app
	say "Amplify app $APP_ID ← compute role"
	# a just-created role takes a few seconds to become assumable, so retry
	if [[ $DRY == 1 ]]; then
		run aws_ amplify update-app --app-id "$APP_ID" --compute-role-arn "arn:aws:iam::$account:role/$ROLE"
	else
		local tries=0
		until aws_ amplify update-app --app-id "$APP_ID" --compute-role-arn "arn:aws:iam::$account:role/$ROLE" >/dev/null 2>&1; do
			tries=$((tries + 1))
			if ((tries >= 8)); then
				aws_ amplify update-app --app-id "$APP_ID" --compute-role-arn "arn:aws:iam::$account:role/$ROLE" >/dev/null
				exit 1
			fi
			say "  role not visible to Amplify yet, retrying in 10s ($tries/8)"
			sleep 10
		done
	fi

	# 5. env vars, merged into the existing ones (update-app replaces the whole map)
	say "Amplify env vars (merged, existing ones kept)"
	local current secret merged
	current=$(aws_ amplify get-app --app-id "$APP_ID" --query 'app.environmentVariables' --output json)
	[[ "$current" == "null" ]] && current='{}'
	secret=$(jq -r '.LINKS_SESSION_SECRET // empty' <<<"$current")
	[[ -z "$secret" ]] && secret=$(openssl rand -base64 48 | tr -d '\n')
	merged=$(jq -c --arg secret "$secret" --arg allowed "$(printf '%s' "$SENAH_EMAIL${TOPH_EMAIL:+,$TOPH_EMAIL}")" \
		--arg table "$TABLE" --arg bucket "$BUCKET" --arg region "$REGION" \
		'. + {LINKS_TABLE:$table, LINKS_BUCKET:$bucket, LINKS_REGION:$region, LINKS_ALLOWED_EMAILS:$allowed,
		      LINKS_SESSION_SECRET:$secret, LINKS_FROM_EMAIL:"studio@senahpark.com", LINKS_SITE_ORIGIN:"https://senahpark.com"}' <<<"$current")
	say "  keys after merge: $(jq -r 'keys | join(", ")' <<<"$merged")"
	if [[ $DRY == 1 ]]; then
		printf '  [dry-run] aws amplify update-app --app-id %s --environment-variables «%s keys, values not shown»\n' "$APP_ID" "$(jq 'length' <<<"$merged")"
	else
		aws_ amplify update-app --app-id "$APP_ID" --environment-variables "$merged" >/dev/null
	fi

	local status
	status=$(aws_ sesv2 get-account --query 'ProductionAccessEnabled' --output text 2>/dev/null || echo unknown)
	say "done. SES production access: $status (sandbox is fine: only verified addresses get sign-in links)."
	say "next: Senah clicks the AWS verification email, then deploy (merge to prod)."
}

case "$CMD" in
	data) cmd_data ;;
	access) cmd_access ;;
	*)
		echo "usage: $0 data|access [--dry-run]" >&2
		exit 2
		;;
esac
