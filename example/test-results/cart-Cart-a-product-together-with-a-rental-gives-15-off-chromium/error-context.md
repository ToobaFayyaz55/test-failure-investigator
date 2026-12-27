# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ui/cart.spec.ts >> Cart >> a product together with a rental gives 15% off
- Location: tests/ui/cart.spec.ts:65:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator:  getByTestId('cart-total')
Expected: "$128.05"
Received: "$139.35"
Timeout:  10000ms

Call log:
  - Expect "toHaveText" getByTestId('cart-total') with timeout 10000ms
  - waiting for getByTestId('cart-total')
    23 × locator resolved to <td data-test="cart-total" class="col-md-2 text-end" _ngcontent-ng-c2879330868="">$139.35</td>
       - unexpected value "$139.35"

```

```yaml
- cell "$139.35"
```

# Test source

```ts
  1  | import { isPlainProduct } from '../../src/api/shop-api';
  2  | import { expect, test } from '../../src/fixtures';
  3  | import { cents, usd } from '../../src/money';
  4  | 
  5  | test.describe('Cart', () => {
  6  |   test('a product goes from its page into the cart', { tag: '@smoke' }, async ({ api, productPage, header, checkoutPage }) => {
  7  |     const [product] = await api.findProducts(1, isPlainProduct);
  8  |     await productPage.open(product.id);
  9  |     await productPage.increase.click();
  10 |     await productPage.increase.click();
  11 |     await expect(productPage.quantity).toHaveValue('3');
  12 |     await productPage.addToCart.click();
  13 | 
  14 |     await expect(productPage.toast).toContainText('Product added to shopping cart.');
  15 |     await expect(header.cartQuantity).toHaveText('3');
  16 | 
  17 |     await header.openCart();
  18 |     await expect(checkoutPage.quantity(product.name)).toHaveValue('3');
  19 |     await expect(checkoutPage.linePrice(product.name)).toHaveText(usd(cents(product.price * 3)));
  20 |     await expect(checkoutPage.total).toHaveText(usd(cents(product.price * 3)));
  21 |   });
  22 | 
  23 |   test('the quantity cannot go below 1', async ({ api, productPage }) => {
  24 |     const [product] = await api.findProducts(1, isPlainProduct);
  25 |     await productPage.open(product.id);
  26 |     await productPage.decrease.click();
  27 | 
  28 |     await expect(productPage.quantity).toHaveValue('1');
  29 |   });
  30 | 
  31 |   test('changing a quantity updates the total', async ({ api, useCart, checkoutPage }) => {
  32 |     const [first, second] = await api.findProducts(2, isPlainProduct);
  33 |     await useCart(await api.cartWith([{ product: first, quantity: 1 }, { product: second, quantity: 1 }]), 2);
  34 |     await checkoutPage.open();
  35 |     await expect(checkoutPage.total).toHaveText(usd(cents(first.price + second.price)));
  36 | 
  37 |     await checkoutPage.setQuantity(first.name, 4);
  38 |     await expect(checkoutPage.linePrice(first.name)).toHaveText(usd(cents(first.price * 4)));
  39 |     await expect(checkoutPage.total).toHaveText(usd(cents(first.price * 4 + second.price)));
  40 |   });
  41 | 
  42 |   test('a quantity above 99 becomes 99', async ({ api, useCart, checkoutPage }) => {
  43 |     const [product] = await api.findProducts(1, isPlainProduct);
  44 |     await useCart(await api.cartWith([{ product, quantity: 1 }]), 1);
  45 |     await checkoutPage.open();
  46 |     await checkoutPage.setQuantity(product.name, 100);
  47 | 
  48 |     await expect(checkoutPage.quantity(product.name)).toHaveValue('99');
  49 |     await expect(checkoutPage.total).toHaveText(usd(cents(product.price * 99)));
  50 |   });
  51 | 
  52 |   test('removing the last product empties the cart', async ({ api, useCart, checkoutPage }) => {
  53 |     const [first, second] = await api.findProducts(2, isPlainProduct);
  54 |     await useCart(await api.cartWith([{ product: first, quantity: 1 }, { product: second, quantity: 2 }]), 3);
  55 |     await checkoutPage.open();
  56 | 
  57 |     await checkoutPage.remove(first.name);
  58 |     await expect(checkoutPage.row(first.name)).toHaveCount(0);
  59 |     await expect(checkoutPage.total).toHaveText(usd(cents(second.price * 2)));
  60 | 
  61 |     await checkoutPage.remove(second.name);
  62 |     await expect(checkoutPage.emptyMessage).toBeVisible();
  63 |   });
  64 | 
  65 |   test('a product together with a rental gives 15% off', async ({ api, useCart, checkoutPage, page }) => {
  66 |     const [product] = await api.findProducts(1, isPlainProduct);
  67 |     const { data } = await (await api.products({ is_rental: 'true' })).json();
  68 |     const rental = data.find((p: { is_eco_friendly: boolean }) => !p.is_eco_friendly) ?? data[0];
  69 |     await useCart(await api.cartWith([{ product, quantity: 1 }, { product: rental, quantity: 1 }]), 2);
  70 |     await checkoutPage.open();
  71 | 
  72 |     const subtotal = cents(product.price + rental.price);
  73 |     await expect(page.getByTestId('cart-subtotal')).toHaveText(usd(subtotal));
> 74 |     await expect(checkoutPage.total).toHaveText(usd(cents(subtotal * 0.85)));
     |                                      ^ Error: expect(locator).toHaveText(expected) failed
  75 |   });
  76 | });
  77 | 
```