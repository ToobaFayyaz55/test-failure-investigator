# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ui/catalog.spec.ts >> Product catalogue >> sort by price, cheapest first
- Location: tests/ui/catalog.spec.ts:31:9

# Error details

```
Error: expect(received).toEqual(expected) // deep equality

- Expected  - 8
+ Received  + 8

  Array [
-   46.5,
-   48.41,
-   58.48,
-   61.16,
-   66.54,
-   73.59,
-   80.19,
-   86.71,
    89.55,
+   86.71,
+   80.19,
+   73.59,
+   66.54,
+   61.16,
+   58.48,
+   48.41,
+   46.5,
  ]
```

# Page snapshot

```yaml
- generic [ref=e2]:
  - generic [ref=e3]:
    - text: View the
    - link "Documentation" [ref=e4] [cursor=pointer]:
      - /url: https://testsmith-io.github.io/practice-software-testing/#/
    - text: for this application.
  - generic [ref=e5]:
    - generic [ref=e7]:
      - generic [ref=e8]: Practice Black Box Testing & Bug Hunting
      - button "Testing Guide" [ref=e9] [cursor=pointer]
    - navigation [ref=e10]:
      - generic [ref=e11]:
        - link "Practice Software Testing - Toolshop" [ref=e12] [cursor=pointer]:
          - /url: /
        - generic [ref=e31]:
          - menubar "Main menu" [ref=e32]:
            - menuitem [ref=e33]:
              - link "Home" [ref=e34] [cursor=pointer]:
                - /url: /
            - menuitem [ref=e35]:
              - button "Categories" [ref=e36] [cursor=pointer]
            - menuitem [ref=e37]:
              - link "Contact" [ref=e38] [cursor=pointer]:
                - /url: /contact
            - menuitem [ref=e39]:
              - link "Sign in" [ref=e40] [cursor=pointer]:
                - /url: /auth/login
          - button "Select language" [ref=e42] [cursor=pointer]: EN
  - generic [ref=e47]:
    - generic [ref=e48]:
      - paragraph [ref=e49]:
        - img "Banner" [ref=e50]
      - separator [ref=e51]
    - generic [ref=e52]:
      - generic [ref=e53]:
        - heading [level=4] [ref=e54]
        - separator [ref=e58]
        - combobox "sort" [ref=e61]:
          - option
          - option "Name (A - Z)"
          - option "Name (Z - A)"
          - option "Price (High - Low)"
          - option "Price (Low - High)" [selected]
          - option "CO₂ Rating (A - E)"
          - option "CO₂ Rating (E - A)"
        - heading [level=4] [ref=e62]
        - separator [ref=e66]
        - generic "ngx-slider" [ref=e68]:
          - slider "ngx-slider" [ref=e73] [cursor=pointer]
          - slider "ngx-slider-max" [ref=e74] [cursor=pointer]
          - generic [ref=e75]: "0"
          - generic [ref=e76]: "200"
          - generic [ref=e77]: "1"
          - generic [ref=e78]: "100"
        - heading [level=4] [ref=e80]
        - separator [ref=e84]
        - generic [ref=e86]:
          - generic [ref=e87]: Search
          - textbox "Search" [ref=e88]
          - button "X" [ref=e89] [cursor=pointer]
          - button "Search" [ref=e90] [cursor=pointer]
        - heading [level=4] [ref=e91]
        - separator [ref=e95]
        - heading "By category:" [level=4] [ref=e96]
        - group "Categories" [ref=e97]:
          - generic [ref=e99]:
            - generic [ref=e100]:
              - checkbox "Hand Tools" [ref=e101]
              - text: Hand Tools
            - list [ref=e102]:
              - group "Categories" [ref=e103]:
                - generic [ref=e106]:
                  - checkbox "Hammer" [ref=e107]
                  - text: Hammer
                - generic [ref=e109]:
                  - checkbox "Hand Saw" [ref=e110]
                  - text: Hand Saw
                - generic [ref=e112]:
                  - checkbox "Wrench" [ref=e113]
                  - text: Wrench
                - generic [ref=e115]:
                  - checkbox "Screwdriver" [ref=e116]
                  - text: Screwdriver
                - generic [ref=e118]:
                  - checkbox "Pliers" [ref=e119]
                  - text: Pliers
                - generic [ref=e121]:
                  - checkbox "Chisels" [ref=e122]
                  - text: Chisels
                - generic [ref=e124]:
                  - checkbox "Measures" [ref=e125]
                  - text: Measures
          - generic [ref=e126]:
            - generic [ref=e127]:
              - checkbox "Power Tools" [ref=e128]
              - text: Power Tools
            - list [ref=e129]:
              - group "Categories" [ref=e130]:
                - generic [ref=e133]:
                  - checkbox "Grinder" [ref=e134]
                  - text: Grinder
                - generic [ref=e136]:
                  - checkbox "Sander" [ref=e137]
                  - text: Sander
                - generic [ref=e139]:
                  - checkbox "Saw" [ref=e140]
                  - text: Saw
                - generic [ref=e142]:
                  - checkbox "Drill" [ref=e143]
                  - text: Drill
          - generic [ref=e144]:
            - generic [ref=e145]:
              - checkbox "Other" [ref=e146]
              - text: Other
            - list [ref=e147]:
              - group "Categories" [ref=e148]:
                - generic [ref=e151]:
                  - checkbox "Tool Belts" [ref=e152]
                  - text: Tool Belts
                - generic [ref=e154]:
                  - checkbox "Storage Solutions" [ref=e155]
                  - text: Storage Solutions
                - generic [ref=e157]:
                  - checkbox "Workbench" [ref=e158]
                  - text: Workbench
                - generic [ref=e160]:
                  - checkbox "Safety Gear" [ref=e161]
                  - text: Safety Gear
                - generic [ref=e163]:
                  - checkbox "Fasteners" [ref=e164]
                  - text: Fasteners
        - heading "By brand:" [level=4] [ref=e166]
        - group "Brands" [ref=e167]:
          - generic [ref=e170]:
            - checkbox "ForgeFlex Tools" [ref=e171]
            - text: ForgeFlex Tools
          - generic [ref=e173]:
            - checkbox "MightyCraft Hardware" [ref=e174]
            - text: MightyCraft Hardware
        - heading "Sustainability:" [level=4] [ref=e176]
        - group "Eco-Friendly Products" [ref=e177]:
          - generic [ref=e180]:
            - checkbox "Show only eco-friendly products" [ref=e181]
            - text: Show only eco-friendly products
      - generic [ref=e182]:
        - generic [ref=e183]:
          - 'link "Drawer Tool Cabinet ECO Compare Drawer Tool Cabinet CO₂: A B C D E $89.55" [ref=e184] [cursor=pointer]':
            - /url: /product/01MAT40KN53B7F6B7MTYE1T94N
            - generic [ref=e185]:
              - img "Drawer Tool Cabinet" [ref=e186]
              - generic [ref=e187]: ECO
              - button "Compare" [ref=e191]
            - generic [ref=e195]:
              - heading "Drawer Tool Cabinet" [level=5] [ref=e196]
              - generic "A = most environmentally friendly, E = higher environmental impact" [ref=e197]:
                - text: "CO₂:"
                - generic [ref=e198]: A
                - generic [ref=e199]: B
                - generic [ref=e200]: C
                - generic [ref=e201]: D
                - generic [ref=e202]: E
            - generic [ref=e203]: $89.55
          - 'link "Tool Cabinet ECO Compare Tool Cabinet CO₂: A B C D E $86.71" [ref=e205] [cursor=pointer]':
            - /url: /product/01MAT40KN53B7F6B7MTYE1T94P
            - generic [ref=e206]:
              - img "Tool Cabinet" [ref=e207]
              - generic [ref=e208]: ECO
              - button "Compare" [ref=e212]
            - generic [ref=e216]:
              - heading "Tool Cabinet" [level=5] [ref=e217]
              - generic "A = most environmentally friendly, E = higher environmental impact" [ref=e218]:
                - text: "CO₂:"
                - generic [ref=e219]: A
                - generic [ref=e220]: B
                - generic [ref=e221]: C
                - generic [ref=e222]: D
                - generic [ref=e223]: E
            - generic [ref=e224]: $86.71
          - 'link "Circular Saw Compare Circular Saw CO₂: A B C D E $80.19" [ref=e226] [cursor=pointer]':
            - /url: /product/01MAT40KN9XHNB9ANKB6T4ZNQV
            - generic [ref=e227]:
              - img "Circular Saw" [ref=e228]
              - button "Compare" [ref=e229]
            - generic [ref=e233]:
              - heading "Circular Saw" [level=5] [ref=e234]
              - generic "A = most environmentally friendly, E = higher environmental impact" [ref=e235]:
                - text: "CO₂:"
                - generic [ref=e236]: A
                - generic [ref=e237]: B
                - generic [ref=e238]: C
                - generic [ref=e239]: D
                - generic [ref=e240]: E
            - generic [ref=e241]: $80.19
          - 'link "Belt Sander Compare Belt Sander CO₂: A B C D E $73.59" [ref=e243] [cursor=pointer]':
            - /url: /product/01MAT40KN8KARY21GTQX75YRZ6
            - generic [ref=e244]:
              - img "Belt Sander" [ref=e245]
              - button "Compare" [ref=e246]
            - generic [ref=e250]:
              - heading "Belt Sander" [level=5] [ref=e251]
              - generic "A = most environmentally friendly, E = higher environmental impact" [ref=e252]:
                - text: "CO₂:"
                - generic [ref=e253]: A
                - generic [ref=e254]: B
                - generic [ref=e255]: C
                - generic [ref=e256]: D
                - generic [ref=e257]: E
            - generic [ref=e258]: $73.59
          - 'link "Cordless Drill 24V Compare Cordless Drill 24V CO₂: A B C D E $66.54" [ref=e260] [cursor=pointer]':
            - /url: /product/01MAT40KNBB62ZWAKE38MDBYTX
            - generic [ref=e261]:
              - img "Cordless Drill 24V" [ref=e262]
              - button "Compare" [ref=e263]
            - generic [ref=e267]:
              - heading "Cordless Drill 24V" [level=5] [ref=e268]
              - generic "A = most environmentally friendly, E = higher environmental impact" [ref=e269]:
                - text: "CO₂:"
                - generic [ref=e270]: A
                - generic [ref=e271]: B
                - generic [ref=e272]: C
                - generic [ref=e273]: D
                - generic [ref=e274]: E
            - generic [ref=e275]: $66.54
          - 'link "Leather toolbelt ECO Compare Leather toolbelt CO₂: A B C D E $61.16" [ref=e277] [cursor=pointer]':
            - /url: /product/01MAT40KN72YFFK22Q2RT3TC3M
            - generic [ref=e278]:
              - img "Leather toolbelt" [ref=e279]
              - generic [ref=e280]: ECO
              - button "Compare" [ref=e284]
            - generic [ref=e288]:
              - heading "Leather toolbelt" [level=5] [ref=e289]
              - generic "A = most environmentally friendly, E = higher environmental impact" [ref=e290]:
                - text: "CO₂:"
                - generic [ref=e291]: A
                - generic [ref=e292]: B
                - generic [ref=e293]: C
                - generic [ref=e294]: D
                - generic [ref=e295]: E
            - generic [ref=e296]: $61.16
          - 'link "Sheet Sander Compare Sheet Sander CO₂: A B C D E $58.48" [ref=e298] [cursor=pointer]':
            - /url: /product/01MAT40KN8KARY21GTQX75YRZ5
            - generic [ref=e299]:
              - img "Sheet Sander" [ref=e300]
              - button "Compare" [ref=e301]
            - generic [ref=e305]:
              - heading "Sheet Sander" [level=5] [ref=e306]
              - generic "A = most environmentally friendly, E = higher environmental impact" [ref=e307]:
                - text: "CO₂:"
                - generic [ref=e308]: A
                - generic [ref=e309]: B
                - generic [ref=e310]: C
                - generic [ref=e311]: D
                - generic [ref=e312]: E
            - generic [ref=e313]: $58.48
          - 'link "Bolt Cutters Compare Bolt Cutters CO₂: A B C D E $48.41" [ref=e315] [cursor=pointer]':
            - /url: /product/01MAT40KMESTFWNJXJ0TJPJWPW
            - generic [ref=e316]:
              - img "Bolt Cutters" [ref=e317]
              - button "Compare" [ref=e318]
            - generic [ref=e322]:
              - heading "Bolt Cutters" [level=5] [ref=e323]
              - generic "A = most environmentally friendly, E = higher environmental impact" [ref=e324]:
                - text: "CO₂:"
                - generic [ref=e325]: A
                - generic [ref=e326]: B
                - generic [ref=e327]: C
                - generic [ref=e328]: D
                - generic [ref=e329]: E
            - generic [ref=e330]: $48.41
          - 'link "Cordless Drill 12V Compare Cordless Drill 12V CO₂: A B C D E $46.50" [ref=e332] [cursor=pointer]':
            - /url: /product/01MAT40KNCRQDT4N2SP4QHYADF
            - generic [ref=e333]:
              - img "Cordless Drill 12V" [ref=e334]
              - button "Compare" [ref=e335]
            - generic [ref=e339]:
              - heading "Cordless Drill 12V" [level=5] [ref=e340]
              - generic "A = most environmentally friendly, E = higher environmental impact" [ref=e341]:
                - text: "CO₂:"
                - generic [ref=e342]: A
                - generic [ref=e343]: B
                - generic [ref=e344]: C
                - generic [ref=e345]: D
                - generic [ref=e346]: E
            - generic [ref=e347]: $46.50
        - navigation [ref=e351]:
          - list [ref=e352]:
            - listitem [ref=e353]:
              - button "Previous": «
            - listitem [ref=e354]:
              - button "Page-1" [ref=e355] [cursor=pointer]: "1"
            - listitem [ref=e356]:
              - button "Page-2" [ref=e357] [cursor=pointer]: "2"
            - listitem [ref=e358]:
              - button "Page-3" [ref=e359] [cursor=pointer]: "3"
            - listitem [ref=e360]:
              - button "Page-4" [ref=e361] [cursor=pointer]: "4"
            - listitem [ref=e362]:
              - button "Page-5" [ref=e363] [cursor=pointer]: "5"
            - listitem [ref=e364]:
              - button "Next" [ref=e365] [cursor=pointer]: »
  - contentinfo [ref=e367]:
    - generic [ref=e368]:
      - text: This is a DEMO application (
      - link "GitHub repo" [ref=e369] [cursor=pointer]:
        - /url: https://github.com/testsmith-io/practice-software-testing
      - text: ), used for software testing training purpose. |
      - link "Privacy Policy" [ref=e370] [cursor=pointer]:
        - /url: /privacy
      - text: "| Banner photo by"
      - link "Barn Images" [ref=e371] [cursor=pointer]:
        - /url: https://unsplash.com/@barnimages
      - text: "on"
      - link "Unsplash" [ref=e372] [cursor=pointer]:
        - /url: https://unsplash.com/photos/t5YUoHW6zRo
      - text: .
    - generic [ref=e373]: v6.0.0 | Built 2026-07-05 | Angular 20.0.5
  - button "Open chat" [ref=e375] [cursor=pointer]
  - button "Show live shop activity" [ref=e379] [cursor=pointer]
```

# Test source

```ts
  1  | import type { SortOption } from '../../src/pages/catalog-page';
  2  | import { expect, test } from '../../src/fixtures';
  3  | 
  4  | test.describe('Product catalogue', () => {
  5  |   test.beforeEach(async ({ catalogPage }) => {
  6  |     await catalogPage.open();
  7  |   });
  8  | 
  9  |   test('search shows only matching products', { tag: '@smoke' }, async ({ catalogPage }) => {
  10 |     await catalogPage.search('hammer');
  11 | 
  12 |     await expect(catalogPage.searchTerm).toHaveText('hammer');
  13 |     await expect(catalogPage.names.first()).toBeVisible();
  14 |     for (const name of await catalogPage.names.allInnerTexts()) {
  15 |       expect(name.toLowerCase()).toContain('hammer');
  16 |     }
  17 |   });
  18 | 
  19 |   test('search without a match says so', async ({ catalogPage }) => {
  20 |     await catalogPage.search('no such tool 123');
  21 | 
  22 |     await expect(catalogPage.noResults).toHaveText('There are no products found.');
  23 |     await expect(catalogPage.names).toHaveCount(0);
  24 |   });
  25 | 
  26 |   const priceSorts: { option: SortOption; order: string; direction: 1 | -1 }[] = [
  27 |     { option: 'price,asc', order: 'cheapest first', direction: 1 },
  28 |     { option: 'price,desc', order: 'most expensive first', direction: -1 },
  29 |   ];
  30 |   for (const { option, order, direction } of priceSorts) {
  31 |     test(`sort by price, ${order}`, async ({ catalogPage }) => {
  32 |       await catalogPage.sortBy(option);
  33 | 
  34 |       const prices = await catalogPage.priceValues();
> 35 |       expect(prices).toEqual([...prices].sort((a, b) => (a - b) * direction));
     |                      ^ Error: expect(received).toEqual(expected) // deep equality
  36 |       expect(prices[0]).not.toBe(prices.at(-1));
  37 |     });
  38 |   }
  39 | 
  40 |   test('the category filter agrees with the API', async ({ catalogPage, api }) => {
  41 |     await catalogPage.filterBy('Pliers');
  42 | 
  43 |     const pliers = await api.findProducts(1, (p) => p.category.name === 'Pliers');
  44 |     const all = await api.products({ by_category: pliers[0].category.id });
  45 |     const expected = ((await all.json()) as { data: { name: string }[] }).data.map((p) => p.name).sort();
  46 |     expect((await catalogPage.names.allInnerTexts()).map((n) => n.trim()).sort()).toEqual(expected);
  47 |   });
  48 | 
  49 |   test('the next page shows other products', async ({ catalogPage }) => {
  50 |     const firstPage = await catalogPage.names.allInnerTexts();
  51 |     await catalogPage.goToPage(2);
  52 | 
  53 |     const secondPage = await catalogPage.names.allInnerTexts();
  54 |     expect(secondPage.filter((name) => firstPage.includes(name))).toEqual([]);
  55 |   });
  56 | 
  57 |   test('a product card opens the matching product', async ({ catalogPage, productPage }) => {
  58 |     const name = (await catalogPage.names.first().innerText()).trim();
  59 |     const [price] = await catalogPage.priceValues();
  60 |     await catalogPage.openProduct(name);
  61 | 
  62 |     await expect(productPage.name).toContainText(name);
  63 |     await expect(productPage.price).toHaveText(price.toFixed(2));
  64 |   });
  65 | 
  66 |   test('a product that is out of stock cannot be bought', async ({ api, productPage }) => {
  67 |     const [product] = await api.findProducts(1, (p) => !p.in_stock && !p.is_rental);
  68 |     await productPage.open(product.id);
  69 | 
  70 |     await expect(productPage.outOfStock).toBeVisible();
  71 |     await expect(productPage.addToCart).toBeDisabled();
  72 |   });
  73 | });
  74 | 
```