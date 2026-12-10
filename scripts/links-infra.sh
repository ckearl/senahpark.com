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
	echo "access: not implemented yet (Task 13)" >&2
	exit 1
}

case "$CMD" in
	data) cmd_data ;;
	access) cmd_access ;;
	*)
		echo "usage: $0 data|access [--dry-run]" >&2
		exit 2
		;;
esac
