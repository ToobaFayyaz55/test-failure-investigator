# Known bugs

The bug reports of [toolshop-manual-testing](https://github.com/ToobaFayyaz55/toolshop-manual-testing), without the screenshots.
Each `##` section is one entry that the investigator can find.

## BUG-01: Changing the password stores it in plain text and locks the customer out

**Severity:** Critical | **Priority:** P1 | **Area:** Profile

**Steps**

1. Sign in as a customer
2. Open My account > Profile
3. Enter the current password and a new one twice, then click Change Password
4. Sign out and sign in with the new password

**Expected:** The new password is stored as a hash and works at the next sign in.

**Actual:** "Your password is successfully updated!" appears, but neither the new nor the old password works (401). The users table holds the new password as typed.

## BUG-02: Anyone can create products without signing in

**Severity:** Critical | **Priority:** P1 | **Area:** API

**Steps**

1. Without a token, send POST /products with a valid product body

**Expected:** 401 or 403.

**Actual:** 201 Created. The product is saved.

## BUG-03: A customer can read another customer's invoice

**Severity:** Critical | **Priority:** P1 | **Area:** API

**Steps**

1. Sign in as customer and note an invoice id from GET /invoices
2. Sign in as customer2
3. Send GET /invoices/{id} with the token of customer2

**Expected:** 401, 403 or 404.

**Actual:** 200 with the billing address and payment details of the other customer.

## BUG-04: A customer can change the status of another customer's order

**Severity:** Critical | **Priority:** P1 | **Area:** API

**Steps**

1. Sign in as customer2
2. Send PUT /invoices/{id}/status for an invoice of customer, with status ON_HOLD

**Expected:** 401 or 403.

**Actual:** 200. The order status becomes ON_HOLD in the database.

## BUG-05: A customer can list all users

**Severity:** High | **Priority:** P1 | **Area:** API

**Steps**

1. Sign in as customer
2. Send GET /users with that token

**Expected:** 401 or 403.

**Actual:** 200 with the user list.

## BUG-06: The application log is public

**Severity:** High | **Priority:** P1 | **Area:** API

**Steps**

1. Without a token, open GET /logs/laravel.log

**Expected:** 401, 403 or 404.

**Actual:** 200. The log is returned and contains customer e-mail addresses.

## BUG-07: The API accepts an order total that does not match its lines

**Severity:** High | **Priority:** P1 | **Area:** API

**Steps**

1. Sign in as customer
2. Send POST /invoices with one line of 2 x 14.15 and total 0.01

**Expected:** The server calculates the total itself or refuses the request.

**Actual:** 201. The invoice is stored with a total of 0.01.

## BUG-08: Accounts are never locked after failed sign ins

**Severity:** High | **Priority:** P1 | **Area:** Login

**Steps**

1. Enter a wrong password for the same customer three times
2. Try a fourth time

**Expected:** "User is locked - Login not possible!" (US3370 UC1).

**Actual:** "Invalid email or password" every time. failed_login_attempts stays 0, and the correct password still works after three failures.

**Note:** TC-LOG-07 is blocked by this bug.

## BUG-09: The profile API returns the password hash

**Severity:** High | **Priority:** P1 | **Area:** API

**Steps**

1. Sign in as customer
2. Send GET /users/me

**Expected:** Profile data without the password field.

**Actual:** The response contains the password hash.

## BUG-10: Registering a known e-mail reveals a password hint

**Severity:** High | **Priority:** P1 | **Area:** Registration

**Steps**

1. Register with customer@practicesoftwaretesting.com

**Expected:** A neutral message that the e-mail is already in use.

**Actual:** "User already registered - Your password hint is: Name of your cat!"

## BUG-11: Items cannot be removed from the cart

**Severity:** High | **Priority:** P1 | **Area:** Cart

**Steps**

1. Add two products
2. Open the cart
3. Click the red button on a line

**Expected:** The line disappears and the total drops.

**Actual:** Nothing happens. Both lines and the total stay.

## BUG-12: An order is not placed after "Payment was successful"

**Severity:** High | **Priority:** P1 | **Area:** Checkout

**Steps**

1. Go through checkout to the payment step
2. Fill in valid data and click Confirm once

**Expected:** The order is placed, or the page clearly says that one more step is needed.

**Actual:** "Payment was successful" appears but no invoice exists. The order is created only when Confirm is clicked again.

## BUG-13: Profile changes cannot be saved

**Severity:** High | **Priority:** P1 | **Area:** Profile

**Steps**

1. Open Profile
2. Change the phone number and click Update Profile

**Expected:** The change is stored and confirmed.

**Actual:** "Resource not found". The page calls PUT /user/{id}, which returns 404. The API route is /users/{id}.

## BUG-14: Invoice details show wrong and missing billing data

**Severity:** High | **Priority:** P1 | **Area:** Invoices

**Steps**

1. Place an order billed to Main 1, Lahore, Punjab, PK, paid by Bank Transfer
2. Open the invoice details

**Expected:** The billing address and payment method match the order.

**Actual:** Address, postcode and state show "undefined", city and country are swapped, and the payment method shows "Method not found".

## BUG-15: Sorting by name and by price is reversed

**Severity:** High | **Priority:** P2 | **Area:** Catalogue

**Steps**

1. Open the home page
2. Choose Name (A - Z)
3. Repeat for the other name and price options

**Expected:** The order matches the label.

**Actual:** A - Z lists Z to A and the other way round. High - Low starts with the cheapest product and Low - High with the most expensive.

## BUG-16: The price range ignores its upper limit

**Severity:** High | **Priority:** P2 | **Area:** Catalogue

**Steps**

1. Open the home page and leave the price slider at 1 to 100
2. Sort so the most expensive product comes first

**Expected:** No product above $100.

**Actual:** A product for $125.23 is listed. The request sends between=price,1 without the upper value.

## BUG-17: PDF and JPG attachments are refused

**Severity:** High | **Priority:** P2 | **Area:** File upload

**Steps**

1. Fill in the contact form
2. Attach a 1 KB .pdf or .jpg file
3. Click Send

**Expected:** The file is accepted (US6100 ACC2).

**Actual:** "The file extension is incorrect, we only accept txt files." The page itself says txt, pdf and jpg are allowed.

**Note:** The message text is stored before the file is refused, so trying again creates a duplicate message.

## BUG-18: Eco-friendly filter and CO₂ sorting are reversed

**Severity:** Medium | **Priority:** P2 | **Area:** Catalogue

**Steps**

1. Choose CO₂ Rating (Best First)
2. Then reset and tick Show only eco-friendly products

**Expected:** Rating A and B products come first, and only they pass the eco filter.

**Actual:** Best First starts with rating E. The eco filter lists products rated D.

## BUG-19: File size limits are not enforced

**Severity:** Medium | **Priority:** P2 | **Area:** File upload

**Steps**

1. Fill in the contact form
2. Attach a 0 KB .txt file, then repeat with one of 500 KB + 1 byte

**Expected:** Both are refused with a message (US6100 ACC4 and ACC5).

**Actual:** Both are uploaded and the thank-you message appears.

## BUG-20: The contact form accepts an invalid e-mail

**Severity:** Medium | **Priority:** P2 | **Area:** Contact

**Steps**

1. Fill in the contact form with the e-mail user@@example
2. Click Send

**Expected:** A format error (US3424 ACC4).

**Actual:** The message is sent. The API accepts "not-an-email" as well.

## BUG-21: Search misses products where the term is part of a word

**Severity:** Medium | **Priority:** P2 | **Area:** Search

**Steps**

1. Search for hammer

**Expected:** All 7 products with hammer in the name.

**Actual:** 6 products. Sledgehammer is missing.

## BUG-22: Line totals in the cart always show $00.00

**Severity:** Medium | **Priority:** P2 | **Area:** Cart

**Steps**

1. Add 2 x Combination Pliers and 1 x Slip Joint Pliers
2. Open the cart

**Expected:** Line totals of $28.30 and $9.17.

**Actual:** Both lines show $00.00. The cart total of $37.47 is correct.

## BUG-23: More items than the stock can be added

**Severity:** Medium | **Priority:** P2 | **Area:** Cart

**Steps**

1. Open Combination Pliers (11 in stock)
2. Set the quantity to 12 and click Add to cart

**Expected:** The quantity is refused or limited to 11.

**Actual:** All 12 items are in the cart. The only message is the general error of BUG-32, which says nothing about the stock.

## BUG-24: A 9-character password is accepted although the form asks for 10

**Severity:** Medium | **Priority:** P3 | **Area:** Registration

**Steps**

1. Register with a 9-character password

**Expected:** "Password must be minimal 10 characters long."

**Actual:** The account is created.

## BUG-25: Names with a hyphen or an apostrophe are refused

**Severity:** Medium | **Priority:** P2 | **Area:** Registration

**Steps**

1. Register as Anne-Marie O'Brien

**Expected:** The account is created.

**Actual:** "Invalid character."

## BUG-26: The menu shows "User Data not found" instead of the customer name

**Severity:** Medium | **Priority:** P2 | **Area:** Login

**Steps**

1. Sign in as a customer
2. Look at the menu

**Expected:** The name of the customer.

**Actual:** "User Data not found".

## BUG-27: The profile swaps first and last name and does not show the city

**Severity:** Medium | **Priority:** P2 | **Area:** Profile

**Steps**

1. Sign in as Quinn Tester from Lahore
2. Open Profile

**Expected:** First name Quinn, last name Tester, city Lahore.

**Actual:** First name Tester, last name Quinn, city "City not found".

## BUG-28: Checkout does not prefill the saved postcode

**Severity:** Medium | **Priority:** P3 | **Area:** Checkout

**Steps**

1. Sign in as a customer with postcode 54000
2. Go to the address step

**Expected:** Postcode 54000.

**Actual:** The field contains the text "missing value".

## BUG-29: The payment list offers "Errror 304 - Missing Payment Gateway"

**Severity:** Medium | **Priority:** P3 | **Area:** Checkout

**Steps**

1. Go to the payment step
2. Open the method list

**Expected:** Only real payment methods.

**Actual:** An error text is offered as a method.

## BUG-30: Country and State labels are swapped on the registration page

**Severity:** Medium | **Priority:** P3 | **Area:** Registration

**Steps**

1. Open the registration page
2. Compare the labels with the fields below them

**Expected:** The country list is labelled Country and the text field State.

**Actual:** The country list is labelled State and the state field Country.

## BUG-31: The subject list does not match the specification and contains error texts

**Severity:** Low | **Priority:** P3 | **Area:** Contact

**Steps**

1. Open Contact
2. Open the subject list

**Expected:** Customer Service, Webmaster, General and Info (US3424 ACC5).

**Actual:** General and Info are missing, and "Error 101: Subject not found" and "Error 202: Translation error" are offered.

## BUG-32: Adding to the cart or to favourites shows an error although it works

**Severity:** Medium | **Priority:** P2 | **Area:** Cart

**Steps**

1. Open Combination Pliers and click Add to cart
2. Read the message at the top right, then open the cart
3. Sign in and repeat with Add to favourites

**Expected:** A message confirms that the product was added.

**Actual:** "Oeps, something went wrong." appears, but the product is in the cart or in the favourites.

**Note:** Found during the manual check on the public copy, then confirmed on the local build.

## BUG-33: The empty login form is sent to the server

**Severity:** Low | **Priority:** P4 | **Area:** Login

**Steps**

1. Open Sign in
2. Click Login without typing

**Expected:** Required messages and no request.

**Actual:** A request is sent and "Invalid email or password" appears.

## BUG-34: The file dialog is not limited to the allowed types

**Severity:** Low | **Priority:** P4 | **Area:** File upload

**Steps**

1. Open Contact
2. Click the attachment field

**Expected:** Only txt, pdf and jpg files can be picked (US6100 ACC3).

**Actual:** The field has no accept attribute, so any file can be picked.

## BUG-35: Spelling mistakes on the home page

**Severity:** Low | **Priority:** P4 | **Area:** UI text

**Steps**

1. Open the home page
2. Read the menu and the filter panel

**Expected:** Contact, Sort and Search.

**Actual:** Contakt, Sorth and Serch.

## BUG-36: Logo and search icon are broken images

**Severity:** Low | **Priority:** P4 | **Area:** UI text

**Steps**

1. Open the home page
2. Look at the logo and the Search heading

**Expected:** Both images load.

**Actual:** Both point to broken.png, which does not exist.
