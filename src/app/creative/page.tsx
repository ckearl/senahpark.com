"use client";

import { useState, useEffect, useRef } from "react";

// Card definitions with colors only - sizes will be randomized
const baseCards = [
	{ id: "A", letter: "A", bg: "#FFE5EC", text: "#FFB3C6" },
	{ id: "B", letter: "B", bg: "#E5D4ED", text: "#C4A4D4" },
	{ id: "C", letter: "C", bg: "#FFF8E1", text: "#FFE082" },
	{ id: "D", letter: "D", bg: "#E8F4F8", text: "#A8D8EA" },
	{ id: "E", letter: "E", bg: "#FFF0F5", text: "#FFCCE0" },
	{ id: "F", letter: "F", bg: "#F0E6FF", text: "#D4B5F8" },
	{ id: "G", letter: "G", bg: "#FFFACD", text: "#FFE97F" },
	{ id: "H", letter: "H", bg: "#FFE4E1", text: "#FFB6B0" },
];

// Size variations to randomly assign
const sizeVariations = [
	{ widthMultiplier: 1, heightMultiplier: 1 }, // normal square
	{ widthMultiplier: 1, heightMultiplier: 1 }, // normal square (more common)
	{ widthMultiplier: 1, heightMultiplier: 2 }, // tall
	{ widthMultiplier: 2, heightMultiplier: 1 }, // wide
	{ widthMultiplier: 1.5, heightMultiplier: 1 }, // slightly wide
	{ widthMultiplier: 1, heightMultiplier: 1.5 }, // slightly tall
	{ widthMultiplier: 2, heightMultiplier: 2 }, // big square
	{ widthMultiplier: 1.5, heightMultiplier: 1.5 }, // medium square
];

function makeCards(random: () => number) {
	return Array.from({ length: 200 }, (_, i) => {
		const baseCard = baseCards[i % baseCards.length];
		const randomSize = sizeVariations[Math.floor(random() * sizeVariations.length)];
		return {
			...baseCard,
			...randomSize,
			uniqueId: `${baseCard.id}-${i}`,
		};
	});
}

export default function CreativePage() {
	const [selectedCard, setSelectedCard] = useState<
		(typeof baseCards)[0] | null
	>(null);
	const [translateX, setTranslateX] = useState(0);
	const animationRef = useRef<number>(undefined);
	const gridRef = useRef<HTMLDivElement>(null);

	// Generate enough cards to fill viewport + extra for seamless loop.
	// Plain squares on the server; sizes are shuffled after mount so hydration matches.
	const [cards, setCards] = useState(() => makeCards(() => 0));
	useEffect(() => setCards(makeCards(Math.random)), []);

	useEffect(() => {
		let offset = -window.innerWidth;
		const speed = 30; // pixels per second
		let lastTime = Date.now();

		const animate = () => {
			const currentTime = Date.now();
			const deltaTime = currentTime - lastTime;
			lastTime = currentTime;

			offset += (speed * deltaTime) / 1000;

			// Reset when we've scrolled one full viewport width
			if (offset >= 0) {
				offset = -window.innerWidth;
			}

			setTranslateX(offset);
			animationRef.current = requestAnimationFrame(animate);
		};

		animationRef.current = requestAnimationFrame(animate);

		return () => {
			if (animationRef.current) {
				cancelAnimationFrame(animationRef.current);
			}
		};
	}, []);

	return (
		<div
			style={{
				overflow: "hidden",
				height: "100vh",
				width: "100vw",
				position: "relative",
				background: "#FAFAFA",
			}}
		>
			<div
				style={{
					display: "flex",
					transform: `translateX(${translateX}px)`,
					width: "fit-content",
					gap: "12px",
				}}
			>
				{/* First grid */}
				<div
					ref={gridRef}
					style={{
						display: "grid",
						gridTemplateColumns: "repeat(8, 1fr)",
						gridAutoRows: "150px",
						gridAutoFlow: "dense",
						gap: "12px",
						paddingTop: "12px",
						paddingBottom: "12px",
						width: "100vw",
						height: "100vh",
						flexShrink: 0,
					}}
				>
					{cards.map((card) => (
						<div
							key={card.uniqueId}
							onClick={() => setSelectedCard(card)}
							style={{
								backgroundColor: card.bg,
								borderRadius: "12px",
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
								cursor: "pointer",
								transition: "transform 0.2s ease, box-shadow 0.2s ease",
								gridColumn: `span ${card.widthMultiplier}`,
								gridRow: `span ${card.heightMultiplier}`,
								fontSize: "48px",
								fontWeight: "bold",
								color: card.text,
								userSelect: "none",
							}}
							onMouseEnter={(e) => {
								e.currentTarget.style.transform = "scale(1.05)";
								e.currentTarget.style.boxShadow =
									"0 8px 24px rgba(255, 105, 180, 0.3)";
							}}
							onMouseLeave={(e) => {
								e.currentTarget.style.transform = "scale(1)";
								e.currentTarget.style.boxShadow = "none";
							}}
						>
							{card.letter}
						</div>
					))}
				</div>

				{/* Second grid */}
				<div
					style={{
						display: "grid",
						gridTemplateColumns: "repeat(8, 1fr)",
						gridAutoRows: "150px",
						gridAutoFlow: "dense",
						gap: "12px",
						paddingTop: "12px",
						paddingBottom: "12px",
						width: "100vw",
						height: "100vh",
						flexShrink: 0,
					}}
				>
					{cards.map((card) => (
						<div
							key={`duplicate-${card.uniqueId}`}
							onClick={() => setSelectedCard(card)}
							style={{
								backgroundColor: card.bg,
								borderRadius: "12px",
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
								cursor: "pointer",
								transition: "transform 0.2s ease, box-shadow 0.2s ease",
								gridColumn: `span ${card.widthMultiplier}`,
								gridRow: `span ${card.heightMultiplier}`,
								fontSize: "48px",
								fontWeight: "bold",
								color: card.text,
								userSelect: "none",
							}}
							onMouseEnter={(e) => {
								e.currentTarget.style.transform = "scale(1.05)";
								e.currentTarget.style.boxShadow =
									"0 8px 24px rgba(255, 105, 180, 0.3)";
							}}
							onMouseLeave={(e) => {
								e.currentTarget.style.transform = "scale(1)";
								e.currentTarget.style.boxShadow = "none";
							}}
						>
							{card.letter}
						</div>
					))}
				</div>

				{/* Third grid for seamless wrap */}
				<div
					style={{
						display: "grid",
						gridTemplateColumns: "repeat(8, 1fr)",
						gridAutoRows: "150px",
						gridAutoFlow: "dense",
						gap: "12px",
						paddingTop: "12px",
						paddingBottom: "12px",
						width: "100vw",
						height: "100vh",
						flexShrink: 0,
					}}
				>
					{cards.map((card) => (
						<div
							key={`duplicate2-${card.uniqueId}`}
							onClick={() => setSelectedCard(card)}
							style={{
								backgroundColor: card.bg,
								borderRadius: "12px",
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
								cursor: "pointer",
								transition: "transform 0.2s ease, box-shadow 0.2s ease",
								gridColumn: `span ${card.widthMultiplier}`,
								gridRow: `span ${card.heightMultiplier}`,
								fontSize: "48px",
								fontWeight: "bold",
								color: card.text,
								userSelect: "none",
							}}
							onMouseEnter={(e) => {
								e.currentTarget.style.transform = "scale(1.05)";
								e.currentTarget.style.boxShadow =
									"0 8px 24px rgba(255, 105, 180, 0.3)";
							}}
							onMouseLeave={(e) => {
								e.currentTarget.style.transform = "scale(1)";
								e.currentTarget.style.boxShadow = "none";
							}}
						>
							{card.letter}
						</div>
					))}
				</div>
			</div>

			{/* Modal */}
			{selectedCard && (
				<div
					onClick={() => setSelectedCard(null)}
					style={{
						position: "fixed",
						inset: 0,
						backgroundColor: "rgba(0, 0, 0, 0.5)",
						backdropFilter: "blur(8px)",
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						zIndex: 1000,
					}}
				>
					<div
						onClick={(e) => e.stopPropagation()}
						style={{
							backgroundColor: selectedCard.bg,
							borderRadius: "24px",
							padding: "80px",
							position: "relative",
							minWidth: "400px",
							minHeight: "400px",
							display: "flex",
							alignItems: "center",
							justifyContent: "center",
						}}
					>
						<button
							onClick={() => setSelectedCard(null)}
							style={{
								position: "absolute",
								top: "20px",
								right: "20px",
								width: "40px",
								height: "40px",
								borderRadius: "50%",
								border: "none",
								backgroundColor: "rgba(0, 0, 0, 0.1)",
								cursor: "pointer",
								fontSize: "24px",
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
								transition: "background-color 0.2s ease",
							}}
							onMouseEnter={(e) => {
								e.currentTarget.style.backgroundColor = "rgba(0, 0, 0, 0.2)";
							}}
							onMouseLeave={(e) => {
								e.currentTarget.style.backgroundColor = "rgba(0, 0, 0, 0.1)";
							}}
						>
							×
						</button>
						<div
							style={{
								fontSize: "160px",
								fontWeight: "bold",
								color: selectedCard.text,
							}}
						>
							{selectedCard.letter}
						</div>
					</div>
				</div>
			)}
		</div>
	);
}
