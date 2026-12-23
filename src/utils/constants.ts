export const FILE_FETCH_MULTIPLIER = 3;

export const DEBOUNCE_REFRESH_MS = 1000;
export const MAX_PREVIEW_LENGTH = 800;

export const MAX_CARD_HEIGHT = 600;

// Touch drag (mobile): how long a finger must rest on a card before it is
// picked up, and how far it may drift before that counts as a scroll.
export const TOUCH_DRAG_HOLD_MS = 150;
export const TOUCH_DRAG_MOVE_TOLERANCE_PX = 10;
// A card released in place sooner than this counts as a tap (open the note);
// held longer, it counts as a long-press (open the card menu).
export const TOUCH_MENU_HOLD_MS = 450;
// Auto-scroll while a held card is near the top/bottom edge of the view.
export const TOUCH_DRAG_SCROLL_EDGE_PX = 60;
export const TOUCH_DRAG_SCROLL_STEP_PX = 10;

export const CARD_SIZE = {
	XL: 800,
	LARGE: 500,
	MEDIUM: 250,
	SMALL: 100,
	XS: 0
} as const;

export const PASTEL_SWATCHES = [
	{ name: 'Peach', value: 'var(--pastel-peach)' },
	{ name: 'Yellow', value: 'var(--pastel-yellow)' },
	{ name: 'Green', value: 'var(--pastel-green)' },
	{ name: 'Blue', value: 'var(--pastel-blue)' },
	{ name: 'Purple', value: 'var(--pastel-purple)' },
	{ name: 'Pink', value: 'var(--pastel-magenta)' }
] as const;
