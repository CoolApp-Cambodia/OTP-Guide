# CoolApp OTP developer guide

Public guide for businesses that send sign-in codes with CoolApp OTP: how it works,
the Java and PHP SDKs, sign-in flows, ready-made code screens, and brand assets.

Open `index.html` in a browser, or serve the folder as a static site.

## Contents

| Path | What it is |
|---|---|
| `index.html` | The guide (one page, light and dark, English with Khmer examples) |
| `assets/guide.css`, `assets/guide.js` | Guide styles and scripts. The live demos are simulated and never call the API. |
| `assets/brand/` | Official CoolApp logo (color SVG, white, one-color blue, 512 px PNG) and the "Code sent in CoolApp" badge, light and dark |
| `assets/icons/` | 18 line icons (24 px, take the text color) as single SVGs, plus the sprite `coolapp-otp-icons.svg` |
| `assets/buttons/` | Button images in English and Khmer for mock-ups and slides |
| `samples/web/` | Drop-in code-entry component and buttons (`coolapp-otp.js`, `coolapp-otp.css`, `coolapp-otp-icons.svg`) and a full sign-in page (`index.html`, English and Khmer) |
| `samples/java-spring-boot/` | Runnable Spring Boot 4 sign-in using `kh.com.coolapp:coolapp-otp-java-sdk:0.1.0` |
| `samples/php/` | Runnable plain-PHP sign-in using `coolapp/otp-php-sdk` |
| `samples/php-laravel/` | Laravel controller with routes, rate limits and a cache lock |

## Run the samples

Both server samples serve `samples/web/index.html` and expose `POST /otp/start` and `POST /otp/check`.
Use a test key: `+855000000001` with the code `000000` never sends a message.

```sh
export COOLAPP_KEY_ID=VK_test_...  COOLAPP_SECRET=...

# Java (needs Java 21 and Maven)
cd samples/java-spring-boot && mvn spring-boot:run        # http://localhost:8080

# PHP (needs PHP 8.2+ and Composer)
cd samples/php && composer install
php -S 127.0.0.1:8000 -t public public/index.php          # http://127.0.0.1:8000
```

`COOLAPP_URL` overrides the API origin (default `https://otp.coolapp.com.kh`).

## Publish

The folder is a static site with relative links. Any static host works, for example
GitHub Pages: push the folder to a public repository and turn on Pages for the branch.
Leave out build output such as `samples/java-spring-boot/target/` and `samples/php/vendor/`
(see `.gitignore`).

## Before publishing, check

- **Logo.** The logo files in `assets/brand/` come from coolapp.com.kh (December 2026):
  the vector is the site header's SVG, colored with the app icon's gradient (`#2E61E1` → `#0B47B6`),
  and `coolapp-logo-512.png` is the site's original icon. If marketing has master artwork
  or a brand guide, check the files and colors against it.
- **Khmer wording.** Have a native speaker review the Khmer strings in `index.html`,
  `assets/guide.js` and `samples/web/index.html`.
- **Product facts.** Pricing, limits and the onboarding steps follow the CoolApp Business
  portal as of December 2026. Update them if the portal changes.

## Help and issues

Questions and bug reports: [open an issue](https://github.com/CoolApp-Cambodia/OTP-Guide/issues/new/choose).
Never post a key secret, a real code or a customer's phone number.

CoolApp Support, 24 hours: [chat in CoolApp](https://me.coolapp.chat/#acc/iGmA9VKRRhqQKs4CML2_Sw) or call
078 818 080 (+855 78 818 080).
