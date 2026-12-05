// Which fields to send when one record is attached (populated) inside another.
// Keep these small: the app only needs enough to show a name, call someone or show an item.

// Another person on an order (customer, delivery person): name, SID and contact for delivery
export const PERSON = 'name sid phone address';

// A friend in the friend list
export const FRIEND = 'name sid';

// Shop owner shown on an order or printer card
export const SHOP_OWNER = 'name phone';

// Shop summary inside an order (no image, menu or order list)
export const SHOP_BRIEF = 'shopName shopType verified owner';

// Shop card in lists (image needed for the card)
export const SHOP_CARD = 'shopName shopType verified shopImage owner';

// Product line inside an order (no image or description)
export const PRODUCT_LINE = 'productName price isVeg shopkeeperId';

// Product with image (menu, cart, shopkeeper's live orders)
export const PRODUCT_CARD = 'productName price isVeg desc productImg shopkeeperId';

// Shop with its owner populated, ready for .populate()
export const SHOP_WITH_OWNER = { path: 'shopId', select: SHOP_BRIEF, populate: { path: 'owner', select: SHOP_OWNER } };
