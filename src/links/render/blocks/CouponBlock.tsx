import type { BlockOf } from "../../schema";
import { CouponCopy } from "../islands/CouponCopy";

export function CouponBlock({ block }: { block: BlockOf<"coupon"> }) {
	return (
		<div className="lk-coupon" data-tap-id={block.id}>
			<div className="lk-coupon-main">
				<span className="lk-coupon-scissors" aria-hidden="true">
					✂
				</span>
				<span className="lk-card-title">{block.brand}</span>
				<span className="lk-card-sub">{block.perk}</span>
			</div>
			<div className="lk-coupon-stub">
				<span className="lk-coupon-code">{block.code}</span>
				<CouponCopy code={block.code} url={block.url} blockId={block.id} />
			</div>
		</div>
	);
}
