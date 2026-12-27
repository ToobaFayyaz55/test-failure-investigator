/**
 * Failures with a known cause. Each fault is one deliberate change to the shop, to the tests or to the
 * environment. Running the tests with that change gives a real failure whose cause is certain.
 */
export type Cause = 'product_bug' | 'test_bug' | 'environment' | 'unclear';

export interface Fault {
  id: string;
  /** "dev" cases may be used to improve the rules and the prompt. "test" cases are only for the final score. */
  split: 'dev' | 'test';
  cause: Cause;
  /** The entry in knowledge/known-bugs.md that describes this fault, if there is one. */
  knownBug?: string;
  /** Text replacements in the shop's API, its website or the tests. */
  edits?: { in: 'api' | 'web' | 'tests'; file: string; find: string; replace: string }[];
  /** Shell commands around the run. $SHOP stands for "docker compose -f <shop file>". */
  before?: string;
  after?: string;
  env?: Record<string, string>;
  /** Playwright arguments: which tests take part in the run. */
  run: string;
  /** The failure that becomes the case: a part of the test title, and the Playwright project. */
  pick: string;
  project?: 'api' | 'chromium' | 'mobile';
  /** Evidence that is thrown away, for cases where the cause can no longer be known. */
  drop?: ('trace' | 'page')[];
}

const service = (name: string) => `app/Services/${name}.php`;
const api = (file: string, find: string, replace: string) => ({ in: 'api' as const, file, find, replace });
const web = (file: string, find: string, replace: string) => ({ in: 'web' as const, file: `src/app/${file}`, find, replace });
const tests = (file: string, find: string, replace: string) => ({ in: 'tests' as const, file, find, replace });

const ADD_ITEM_RULES = `public function addItem(Request $request, $id)
    {
        $request->validate([
            'product_id' => 'required|string|exists:products,id',
            'quantity' => 'required|integer|min:1|max:99'`;

const productBugs: Fault[] = [
  // Bugs that are described in the known bug list.
  { id: 'P01', split: 'dev', cause: 'product_bug', knownBug: 'BUG-15',
    edits: [web('_services/product.service.ts', "if (sorting) criteria['sort'] = sorting;\n    if (minPrice", "if (sorting) criteria['sort'] = sorting.endsWith('asc') ? sorting.replace('asc', 'desc') : sorting.replace('desc', 'asc');\n    if (minPrice")],
    run: 'tests/ui/catalog.spec.ts --project=chromium', pick: 'cheapest first' },
  { id: 'P02', split: 'test', cause: 'product_bug', knownBug: 'BUG-08',
    edits: [api(service('UserService'), "$user->increment('failed_login_attempts');", "$user->increment('failed_login_attempts', 0);")],
    run: 'tests/api/customers.api.spec.ts', pick: 'locked after 3 wrong passwords', project: 'api' },
  { id: 'P03', split: 'test', cause: 'product_bug', knownBug: 'BUG-09',
    edits: [api('app/Models/User.php', "'updated_at', 'password', 'role'", "'updated_at', 'role'")],
    run: 'tests/api/customers.api.spec.ts', pick: 'never contains the password', project: 'api' },
  { id: 'P04', split: 'dev', cause: 'product_bug', knownBug: 'BUG-03',
    edits: [api('app/Http/Controllers/InvoiceController.php', 'getInvoice($id, $isAdmin)', 'getInvoice($id, true)')],
    run: 'tests/api/orders.api.spec.ts', pick: 'invoice of someone else', project: 'api' },
  { id: 'P05', split: 'test', cause: 'product_bug', knownBug: 'BUG-05',
    edits: [api('app/Http/Controllers/UserController.php', "['only' => ['index', 'destroy']]", "['only' => ['destroy']]")],
    run: 'tests/api/customers.api.spec.ts', pick: 'cannot list other customers', project: 'api' },
  { id: 'P06', split: 'test', cause: 'product_bug', knownBug: 'BUG-11',
    edits: [web('checkout/cart/cart.component.html', '(click)="delete(item.product_id)"', '')],
    run: 'tests/ui/cart.spec.ts --project=chromium', pick: 'removing the last product' },
  { id: 'P07', split: 'test', cause: 'product_bug', knownBug: 'BUG-22',
    edits: [web('checkout/cart/cart.component.html', '${{ item.quantity * item.product.price | number: \'1.2-2\'', '${{ 0 | number: \'2.2-2\'')],
    run: 'tests/ui/cart.spec.ts --project=chromium', pick: 'changing a quantity updates' },
  { id: 'P08', split: 'test', cause: 'product_bug', knownBug: 'BUG-26',
    edits: [web('header/header.component.ts', "this.name = res.first_name + ' ' + res.last_name;", "this.name = res['user']?.first_name ?? 'User Data not found';")],
    run: 'tests/ui/login.spec.ts --project=chromium', pick: 'can log in and out' },
  { id: 'P09', split: 'dev', cause: 'product_bug', knownBug: 'BUG-32',
    edits: [web('products/detail/detail.component.ts', "this.toastr.success(this.translocoService.translate('toasts.product-added-to-cart'), undefined, { progressBar: true });", "this.toastr.error('Oeps, something went wrong.', undefined, { progressBar: true });")],
    run: 'tests/ui/cart.spec.ts --project=chromium', pick: 'goes from its page into the cart' },
  { id: 'P10', split: 'test', cause: 'product_bug', knownBug: 'BUG-16',
    edits: [api(service('ProductService'), '$query->withFilters($filters);', "if (request('between')) request()->query->set('between', preg_replace('/,[^,]+$/', ',99999', request('between')));\n            $query->withFilters($filters);")],
    run: 'tests/api/products.api.spec.ts', pick: 'price range returns', project: 'api' },

  // Bugs that nobody has reported yet.
  { id: 'P11', split: 'dev', cause: 'product_bug',
    edits: [api(service('CartService'), '$hasProduct && $hasRental ? 15 : null', '$hasProduct && $hasRental ? 7.5 : null')],
    run: 'tests/ui/cart.spec.ts --project=chromium', pick: '15% off' },
  { id: 'P12', split: 'test', cause: 'product_bug',
    edits: [web('checkout/payment/payment.component.ts', 'if (year < currentYear || (year === currentYear && month < currentMonth))', 'if (year < 2000)')],
    run: 'tests/ui/checkout.spec.ts --project=chromium', pick: 'an expired card' },
  { id: 'P13', split: 'test', cause: 'product_bug',
    edits: [web('contact/contact.component.ts', 'Validators.minLength(50)', 'Validators.minLength(51)')],
    run: 'tests/ui/contact.spec.ts --project=chromium', pick: '50 characters is accepted' },
  { id: 'P14', split: 'dev', cause: 'product_bug',
    edits: [api('app/Http/Requests/Customer/StoreCustomer.php', 'subYears(18)', 'subYears(17)')],
    run: 'tests/api/customers.api.spec.ts', pick: 'one day before turning 18', project: 'api' },
  { id: 'P15', split: 'test', cause: 'product_bug',
    edits: [api('app/Http/Controllers/CartController.php', ADD_ITEM_RULES, ADD_ITEM_RULES.replace('max:99', 'max:999'))],
    run: 'tests/api/cart.api.spec.ts', pick: 'adding 100 of a product', project: 'api' },
  { id: 'P16', split: 'test', cause: 'product_bug',
    edits: [api(service('InvoiceService'), "$invoice = Invoice::create($data);\n        Log::debug('Invoice created'", "$data['reference'] = $this->references->next();\n        $invoice = Invoice::create($data);\n        Log::debug('Invoice created'")],
    run: 'tests/api/orders.api.spec.ts', pick: 'invoice total is the sum', project: 'api' },
  { id: 'P17', split: 'test', cause: 'product_bug',
    edits: [web('_services/product.service.ts', "const criteria: Record<string, string> = { page: page.toString() };", "const criteria: Record<string, string> = { page: '1' };")],
    run: 'tests/ui/catalog.spec.ts --project=chromium', pick: 'next page shows other products' },
  { id: 'P18', split: 'test', cause: 'product_bug',
    edits: [web('products/detail/detail.component.html', '[disabled]="!product.in_stock && !product.is_rental" data-test="add-to-cart"', 'data-test="add-to-cart"')],
    run: 'tests/ui/catalog.spec.ts --project=chromium', pick: 'out of stock cannot be bought' },
  { id: 'P19', split: 'test', cause: 'product_bug',
    edits: [web('account/favorites/favorites.component.ts', 'next: () => this.loadFavorites(),', 'next: () => (this.favorites as any).items.splice(0, 1),')],
    run: 'tests/ui/favorites.spec.ts --project=chromium', pick: 'adds a favourite and removes it' },
  { id: 'P20', split: 'test', cause: 'product_bug',
    edits: [api('app/Http/Controllers/ProductController.php', "$this->middleware('role:admin', ['only' => ['destroy']]);", '')],
    run: 'tests/api/products.api.spec.ts', pick: 'cannot delete a product', project: 'api' },
];

const testBugs: Fault[] = [
  { id: 'T01', split: 'dev', cause: 'test_bug',
    edits: [tests('src/pages/login-page.ts', "'login-submit'", "'login-button'")],
    run: 'tests/ui/login.spec.ts --project=chromium', pick: 'a wrong password is refused' },
  { id: 'T02', split: 'dev', cause: 'test_bug',
    edits: [tests('tests/ui/cart.spec.ts', 'gives 15% off', 'gives 20% off'), tests('tests/ui/cart.spec.ts', 'subtotal * 0.85', 'subtotal * 0.8')],
    run: 'tests/ui/cart.spec.ts --project=chromium', pick: '20% off' },
  { id: 'T03', split: 'test', cause: 'test_bug',
    edits: [tests('tests/ui/contact.spec.ts', 'Message must be minimal 50 characters', 'Message must be at least 50 characters')],
    run: 'tests/ui/contact.spec.ts --project=chromium', pick: '49 characters is too short' },
  { id: 'T04', split: 'test', cause: 'test_bug',
    // Reads the products before the answer to the search has arrived. The search is slowed down so that it shows.
    edits: [api(service('ProductService'), '$sanitised = trim(', 'usleep(1500000); $sanitised = trim('),
      tests('src/pages/catalog-page.ts', "await this.afterProductsLoad(() => this.page.getByTestId('search-submit').click(), '/products/search');", "await this.page.getByTestId('search-submit').click();")],
    run: 'tests/ui/catalog.spec.ts --project=chromium', pick: 'search shows only matching' },
  { id: 'T05', split: 'dev', cause: 'test_bug',
    edits: [tests('tests/ui/cart.spec.ts', 'await productPage.open(product.id);\n    await productPage.decrease', "await productPage.open('01HB5N3QK7M2X9');\n    await productPage.decrease")],
    run: 'tests/ui/cart.spec.ts --project=chromium', pick: 'cannot go below 1' },
  { id: 'T06', split: 'test', cause: 'test_bug',
    edits: [tests('src/data/customer.ts', 'email: `buyer.${id}@example.com`', "email: 'buyer@example.com'")],
    run: 'tests/api/orders.api.spec.ts tests/api/customers.api.spec.ts', pick: 'invoice of someone else', project: 'api' },
  { id: 'T07', split: 'test', cause: 'test_bug',
    edits: [tests('tests/api/cart.api.spec.ts', '{ quantity: 100, status: 422 }', '{ quantity: 100, status: 200 }')],
    run: 'tests/api/cart.api.spec.ts', pick: 'adding 100 of a product', project: 'api' },
  { id: 'T08', split: 'test', cause: 'test_bug',
    edits: [tests('src/api/shop-api.ts', "this.send('PUT', `/carts/${cartId}/product/quantity`", "this.send('PUT', `/carts/${cartId}/products/quantity`")],
    run: 'tests/api/cart.api.spec.ts', pick: 'add, change and remove', project: 'api' },
  { id: 'T09', split: 'test', cause: 'test_bug',
    edits: [tests('src/pages/product-page.ts', "page.getByTestId('add-to-cart')", "page.getByRole('button', { name: 'Add' })")],
    run: 'tests/ui/cart.spec.ts --project=chromium', pick: 'goes from its page into the cart' },
  { id: 'T10', split: 'test', cause: 'test_bug',
    edits: [tests('src/fixtures.ts', "localStorage.setItem('auth-token', value)", "localStorage.setItem('token', value)")],
    run: 'tests/ui/favorites.spec.ts --project=chromium', pick: 'adds a favourite and removes it' },
  { id: 'T11', split: 'test', cause: 'test_bug',
    edits: [tests('tests/ui/catalog.spec.ts', 'await expect(productPage.price).toHaveText(price.toFixed(2));', "await expect(productPage.price).toHaveText('14.15');"),
      tests('tests/ui/catalog.spec.ts', 'const name = (await catalogPage.names.first().innerText()).trim();\n    const [price] = await catalogPage.priceValues();', 'const name = (await catalogPage.names.nth(1).innerText()).trim();')],
    run: 'tests/ui/catalog.spec.ts --project=chromium', pick: 'opens the matching product' },
  { id: 'T12', split: 'dev', cause: 'test_bug',
    edits: [tests('src/data/customer.ts', 'date.getUTCFullYear() - years', 'date.getUTCFullYear() - years + 1')],
    run: 'tests/api/customers.api.spec.ts', pick: 'one day after turning 18', project: 'api' },
  { id: 'T13', split: 'test', cause: 'test_bug',
    // Looks for the confirmation only once, straight after the click. Sending is slowed down so that it shows.
    edits: [api('app/Http/Controllers/ContactController.php', 'public function send(StoreContact $request)\n    {', 'public function send(StoreContact $request)\n    {\n        usleep(1500000);'),
      tests('tests/ui/contact.spec.ts', "await contactPage.fill(message);\n    await contactPage.submit.click();\n\n    await expect(contactPage.confirmation).toBeVisible();", "await contactPage.fill(message);\n    await contactPage.submit.click();\n\n    expect(await contactPage.confirmation.isVisible()).toBe(true);")],
    run: 'tests/ui/contact.spec.ts --project=chromium', pick: 'a visitor can send a message' },
];

const environment: Fault[] = [
  { id: 'E01', split: 'dev', cause: 'environment',
    before: '$SHOP stop web', after: '$SHOP start web',
    run: 'tests/api/products.api.spec.ts', pick: 'agreed shape', project: 'api' },
  { id: 'E02', split: 'test', cause: 'environment',
    before: '$SHOP stop laravel-api', after: '$SHOP start laravel-api && $SHOP restart web',
    run: 'tests/api/cart.api.spec.ts', pick: 'adding 1 of a product', project: 'api' },
  { id: 'E04', split: 'test', cause: 'environment',
    // The same outage as E01, seen from the browser: the page opens, but without products.
    before: '$SHOP stop web', after: '$SHOP start web',
    run: 'tests/ui/catalog.spec.ts --project=chromium', pick: 'search without a match' },
  { id: 'E05', split: 'test', cause: 'environment',
    env: { BASE_URL: 'http://localhost:4300' },
    run: 'tests/ui/login.spec.ts --project=chromium', pick: 'empty fields show' },
  { id: 'E06', split: 'test', cause: 'environment',
    env: { API_URL: 'http://toolshop-api.internal' },
    run: 'tests/api/orders.api.spec.ts', pick: 'payment by credit-card', project: 'api' },
  { id: 'E07', split: 'test', cause: 'environment',
    // The API address points to the website, which answers every address with its own page.
    env: { API_URL: 'http://localhost:4200' },
    run: 'tests/api/products.api.spec.ts', pick: 'agreed shape', project: 'api' },
  { id: 'E08', split: 'test', cause: 'environment',
    env: { PLAYWRIGHT_BROWSERS_PATH: '/tmp/no-browsers' },
    run: 'tests/ui/contact.spec.ts --project=chromium', pick: 'a visitor can send a message' },
  { id: 'E09', split: 'test', cause: 'environment',
    before: '$SHOP pause laravel-api', after: '$SHOP unpause laravel-api',
    run: 'tests/ui/catalog.spec.ts --project=chromium -g "sort by price"', pick: 'cheapest first' },
  { id: 'E10', split: 'dev', cause: 'environment',
    before: '$SHOP exec -T laravel-api php artisan migrate:fresh --force && $SHOP exec -T laravel-api php artisan cache:clear',
    after: '$SHOP exec -T laravel-api php artisan migrate:fresh --seed --force && $SHOP exec -T laravel-api php artisan cache:clear',
    run: 'tests/api/cart.api.spec.ts', pick: 'add, change and remove', project: 'api' },
  { id: 'E11', split: 'test', cause: 'environment',
    before: '$SHOP exec -T laravel-api sh -c "rm -rf storage/framework/cache/data && touch storage/framework/cache/data"',
    after: '$SHOP exec -T laravel-api sh -c "rm -f storage/framework/cache/data && mkdir storage/framework/cache/data && chmod 777 storage/framework/cache/data"',
    run: 'tests/api/products.api.spec.ts', pick: 'price range returns', project: 'api' },
  { id: 'E12', split: 'test', cause: 'environment',
    before: '$SHOP exec -T web sh -c "echo \'limit_req_zone \\$binary_remote_addr zone=api:1m rate=10r/m; limit_req zone=api; limit_req_status 429;\' > /etc/nginx/conf.d/limit.conf && nginx -s reload"',
    after: '$SHOP exec -T web sh -c "rm /etc/nginx/conf.d/limit.conf && nginx -s reload"',
    run: 'tests/api/customers.api.spec.ts', pick: 'cannot list other customers', project: 'api' },
];

const unclear: Fault[] = [
  { id: 'U05', split: 'dev', cause: 'unclear',
    // The database is down, but the shop only says "Something went wrong". A crash in the code looks the same.
    before: '$SHOP stop mariadb', after: '$SHOP start --wait mariadb',
    run: 'tests/api/customers.api.spec.ts -g "identifies the customer"', pick: 'identifies the customer', project: 'api' },
  { id: 'U01', split: 'dev', cause: 'unclear', drop: ['trace', 'page'],
    before: '$SHOP pause laravel-api', after: '$SHOP unpause laravel-api',
    run: 'tests/ui/contact.spec.ts --project=chromium', pick: 'a visitor can send a message' },
  { id: 'U02', split: 'test', cause: 'unclear', drop: ['trace', 'page'],
    edits: [web('products/detail/detail.component.ts', "this.toastr.success(this.translocoService.translate('toasts.product-added-to-cart'), undefined, { progressBar: true });", '')],
    run: 'tests/ui/cart.spec.ts --project=chromium -g "from its page"', pick: 'goes from its page into the cart' },
  { id: 'U03', split: 'test', cause: 'unclear', drop: ['trace', 'page'],
    edits: [api('app/Http/Controllers/PaymentController.php', "return $this->preferredFormat(['message' => 'Payment was successful']", "abort(500); return $this->preferredFormat(['message' => 'Payment was successful']")],
    run: 'tests/api/orders.api.spec.ts -g "payment by gift-card"', pick: 'payment by gift-card', project: 'api' },
  { id: 'U04', split: 'test', cause: 'unclear', drop: ['trace', 'page'],
    before: '$SHOP pause laravel-api', after: '$SHOP unpause laravel-api',
    run: 'tests/ui/login.spec.ts --project=chromium -g "in and out"', pick: 'can log in and out' },
];

export const faults: Fault[] = [...productBugs, ...testBugs, ...environment, ...unclear];
