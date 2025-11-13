
import fs from "fs";
import path from "path";
import { chromium } from "playwright";

const USERS_FILE = path.resolve("data/users.json");
const TOKENS_DIR = path.resolve("data/tokens");

// Create token directory if not exist
if (!fs.existsSync(TOKENS_DIR)) fs.mkdirSync(TOKENS_DIR, { recursive: true });

(async () => {
  const users = JSON.parse(fs.readFileSync(USERS_FILE, "utf8"));
  const browser = await chromium.launch({ headless: false, slowMo: 400 });

  const results = [];
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");

  for (const user of users) {
    console.log(`\n🔹 Logging in as: ${user.email}`);
    const context = await browser.newContext();
    const page = await context.newPage();

    let userToken = null;

    // Watch for token response
    page.on("response", async (response) => {
      if (response.url().includes("/user/idms") && response.request().method() === "POST") {
        try {
          const text = await response.text();
          userToken = text;
          console.log(`✅ Token received for ${user.email}`);
        } catch (err) {
          console.error(`❌ Failed to read token for ${user.email}:`, err);
        }
      }
    });

    // Go to main entry page (redirects to IdP)
    await page.goto("https://ecostruxure-power-build-contractors-ppr.dev.se.app/ecorealct/", {
      waitUntil: "load",
      timeout: 120000,
    });

    // IDP login
    await page.getByRole("textbox", { name: /email/i }).fill(user.email);
    await page.getByRole("button", { name: /continue/i }).click();

    await page.getByRole("textbox", { name: /password/i }).fill(user.password);
    await page.getByRole("button", { name: /sign in|login/i }).click();

    // Wait for redirect back to Angular app
    await page.waitForURL(/connectIdms/, { timeout: 120000 });
    console.log(`🔸 Returned to app for ${user.email}, waiting for token...`);

    // Wait up to 10s for Angular to call /user/idms and store token
    await page.waitForTimeout(10000);

    // Fallback: try reading from localStorage
    if (!userToken) {
      const localStorageData = await page.evaluate(() => {
        const data = {};
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          data[key] = localStorage.getItem(key);
        }
        return data;
      });

      // find token key that contains something like JWT
      for (const key in localStorageData) {
        if (localStorageData[key] && localStorageData[key].startsWith("eyJ")) {
          userToken = localStorageData[key];
          console.log(`📦 Fallback token found in localStorage for ${user.email}`);
          break;
        }
      }
    }

    // Save token
    if (userToken) {
      // 🗂️ Save individual token file with timestamp
      const sanitizedEmail = user.email.replace(/[@.]/g, "_");
      // const tokenFile = path.join(TOKENS_DIR, `${sanitizedEmail}.json`);
      // fs.writeFileSync(
      //   tokenFile,
      //   JSON.stringify({ email: user.email, token: userToken, generatedAt: new Date().toISOString() }, null, 2)
      // );
      const tokenFile = path.join(TOKENS_DIR, `${sanitizedEmail}.csv`);
const csvHeader = "username,token\n";

// Create the data row
const dataRow = `${user.email},${userToken}\n`;

// Check if file exists; if not, write header first
if (!fs.existsSync(tokenFile)) {
  fs.writeFileSync(tokenFile, csvHeader, "utf8");
}

// Append the new data row
fs.appendFileSync(tokenFile, dataRow, "utf8");

      console.log(`💾 Token saved: ${tokenFile}`);

      results.push({ email: user.email, token: userToken });
    } else {
      console.warn(`⚠️ No token found for ${user.email}`);
    }

    await context.close();
  }

  await browser.close();

  // ✅ Write summary JSON
  const summaryJsonPath = path.join(TOKENS_DIR, `all_tokens_${timestamp}.json`);
  fs.writeFileSync(summaryJsonPath, JSON.stringify(results, null, 2));

  // ✅ Write summary CSV
  const summaryCsvPath = path.join(TOKENS_DIR, `all_tokens_${timestamp}.csv`);
  const csvHeader = "username,token\n";
  const csvRows = results.map(r => `${r.email},${r.token}`).join("\n");
  fs.writeFileSync(summaryCsvPath, csvHeader + csvRows, "utf8");

  console.log("\n✅ All tokens extracted successfully!");
  console.log(`📁 JSON saved at: ${summaryJsonPath}`);
  console.log(`📁 CSV saved at: ${summaryCsvPath}`);
})();