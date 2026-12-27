# Shop rules

How the Toolshop is meant to behave. The investigator uses this to decide who is right when a test and the shop disagree.
Each `##` section is one entry that the investigator can find.

## Signing in

- A wrong e-mail or password is refused with "Invalid email or password" (API: 401).
- After 3 wrong passwords the account is locked. Even the right password is then refused (API: 423, "Account locked").
- Empty fields show "Email is required" and "Password is required".
- The website keeps the login token in the browser's local storage under the key `auth-token`.
- Account pages send visitors without a login to the login page.
- After signing in, the menu shows the customer's first and last name.

## Registration

- A customer must be at least 18 years old. Someone who turns 18 tomorrow is refused, someone who turned 18 yesterday is accepted (API: 422 and 201).
- An e-mail address can be used once. A second registration is refused with "A customer with this email address already exists." (API: 409).
- A password needs at least 8 characters, with a capital letter, a small letter, a number and a symbol.

## Customer data and permissions

- A profile never contains the password or its hash.
- Only an administrator can list customers or delete products. A customer gets 403.
- A customer can open only their own invoices. The invoice of someone else answers 404.
- Profile and invoices need a login (API: 401 without one).

## Products and catalogue

- Sorting by price works in both directions: cheapest first and most expensive first.
- A price range returns only products from the lowest to the highest price, both included.
- The category filter shows only products of that category.
- Search shows products whose name contains the search term. Without a match the page says "There are no products found."
- Each page of the catalogue shows other products.
- A product that is out of stock shows "Out of stock" and cannot be added to the cart.
- An unknown product id answers 404. Product ids change whenever the shop's data is reset.
- Prices and product names are test data. They can change when the data is reset.

## Cart

- The quantity of a product is between 1 and 99. The API refuses 0 and 100 with 422. The website changes a higher number to 99.
- Adding the same product again raises its quantity.
- Adding a product shows "Product added to shopping cart."
- The line total is price times quantity, and the cart total is the sum of the lines.
- A cart with at least one product for sale and one rental gets a discount of 15%.
- A cart can hold only one Thor Hammer.
- Removing a line takes it out of the cart. A cart without lines says "The cart is empty. Nothing to display."
- The quantity is changed with `PUT /carts/{cartId}/product/quantity`.

## Checkout and payment

- Payment methods: bank transfer, cash on delivery, credit card, buy now pay later, gift card.
- A credit card needs a number in four groups of four digits, an expiration date in the future, and a CVV of 3 or 4 digits. Otherwise a message appears and the order cannot be confirmed.
- The first click on Confirm checks the payment and shows "Payment was successful". The second click places the order.
- A placed order shows "Thanks for your order!" with an invoice number that starts with INV-.
- The invoice total equals the cart total.
- A visitor can buy as a guest, without an account.

## Contact form

- The message needs at least 50 characters. A shorter one shows "Message must be minimal 50 characters".
- Only an empty .txt file can be attached. Another type shows "File should have a txt extension."
- A sent message shows "Thanks for your message! We will contact you shortly."

## Favourites

- A signed-in customer can add a product to the favourites and sees "Product added to your favorites list."
- A visitor sees "Unauthorized, can not add product to your favorite list."
- Removing a favourite takes it off the page.

## Test environment

- The website runs on port 4200 and the API on port 8091. The API needs the PHP service behind nginx, and the MariaDB database.
- The data comes from a seed that is loaded before the tests. A shop without products has not been seeded.
- Every page asks `GET /users/me` who is signed in. The answer 401 is normal for a visitor.
- There is no agreed limit for response times.
