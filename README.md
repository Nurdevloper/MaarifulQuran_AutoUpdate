# মারিফুল কোরআন — স্বয়ংক্রিয় ওয়েব আপডেট

এই রিপোজিটরিতে অ্যাপের ওয়েব কনটেন্ট ও লাইভ আপডেট ব্যবস্থা রাখা হয়েছে। প্রথমবার APK/IPA ইনস্টল করার পর শুধু ওয়েব ফাইল বদলাতে নতুন APK/IPA লাগবে না।

## প্রথমবার ইনস্টল

1. **Actions → Build Android APK and iOS IPA → Run workflow** চালান; `android`, `ios` বা `both` বাছুন।
2. Actions run-এর artifact থেকে installer নামান। `ios` বাছলে IPA-টি **Releases → Maariful Quran Initial Installers**-এও প্রকাশ হবে; `both` বাছলে APK ও IPA দুটোই Release-এ পাবেন।
3. Android-এ APK ইনস্টল করুন। iOS-এ unsigned IPA-টি Sideloadly/AltStore দিয়ে সাইন করে ইনস্টল করুন। দুটো installer-এই `web/icon-512.png` থেকে native app icon তৈরি হয় এবং OTA updater অন্তর্ভুক্ত থাকে।
4. অ্যাপ ইন্টারনেটে চালু রেখে খুলুন। Settings-এ লাইভ আপডেটের অবস্থা দেখা যাবে।

পুরোনো `Maarifulquran_Live` অ্যাপটি আগের আপডেট ঠিকানায় তৈরি এবং এতে এই রিপোজিটরির OTA updater নেই। নতুন Android APK অথবা iOS IPA একবার ইনস্টল করলেই HTML/CSS/JavaScript ও পৃষ্ঠা-ফাইলের পরের আপডেটগুলো OTA-তে আসবে; native plugin, permission বা app identifier বদলালে নতুন installer লাগবে।

## পরের ওয়েব আপডেট

1. `web/index.html` বদলান। প্রয়োজন হলে `web/pages/` বা `web/assets/`-এর ফাইলও আপলোড করুন।
2. শুধু live update চাইলে commit message-এ `[ota-only]` যোগ করুন।
3. `main` branch-এ **Commit changes** করুন। `Publish OTA Update` নিজে চলবে; `[ota-only]` থাকলে APK/IPA build এড়িয়ে যাবে।
4. আগে ইনস্টল করা অ্যাপ চালু বা foreground-এ এলে remote `targetVersion` পরীক্ষা করবে; নতুন সংস্করণ থাকলে hash manifest দিয়ে আপডেট নামিয়ে সক্রিয় করে অ্যাপ reload করবে। ব্যর্থ হলে Settings-এ অবস্থা দেখা যাবে এবং app foreground-এ এলে আবার চেষ্টা করবে।

`version.json` নিজে upload করার দরকার নেই; workflow নিজে তৈরি করবে। সাধারণ `web/` update-এ OTA এবং APK/IPA build দুটোই হবে; শুধু OTA চাইলে commit message-এ `[ota-only]` দিন। Native plugin, permission বা app identifier বদলালে নতুন installer-টি ইনস্টল করতে হবে।

Updater `version.json`-এর `targetVersion`-এর সঙ্গে বর্তমানে সক্রিয় native bundle-এর version মেলায়; `version` হলো bootstrap/recovery সংস্করণ, সেটি active bundle-এর সঙ্গে তুলনা করা যাবে না। Manifest-এর প্রতিটি ফাইলে SHA-256 hash থাকে। নতুন bundle সক্রিয় করতে `set()` app reload করে; ব্যর্থতা Settings-এ দেখায় এবং পরের foreground check-এ আবার চেষ্টা হয়। OTA পেতে অ্যাপকে ইন্টারনেটে চালু রাখুন।

পূর্ণ OTA ZIP GitHub Release-এর `ota-bundles` tag-এ রাখা হয়, কারণ বড় ফাইল GitHub Pages-এ একক ফাইল হিসেবে প্রকাশ করা যায় না। Pages-এ manifest ও hash-সহ আলাদা web asset-গুলো থাকে; Android এবং iOS একই release manifest ব্যবহার করে।

## আইকন আপডেট

`web/apple-touch-icon.png`, `web/favicon.png`, `web/icon-192.png`, `web/icon-512.png` এবং `web/manifest.json` ওয়েব/PWA আইকন। এগুলো `web/`-এ বদলালে OTA workflow স্বয়ংক্রিয়ভাবে নতুন ফাইল প্রকাশ করবে। আগে থেকে Home Screen-এ যোগ করা PWA shortcut-এর icon OS/browser cache করতে পারে, তাই সেটি সঙ্গে সঙ্গে বদলাবে—এ নিশ্চয়তা নেই।

ইনস্টল করা Android/iOS অ্যাপের হোম-স্ক্রিন/launcher আইকন APK/IPA-র native অংশ; ওয়েব OTA দিয়ে সেটি বদলানো যায় না। ওই আইকন বদলাতে নতুন installer তৈরি করে একবার ইনস্টল করতে হবে। Installer workflow-তে নতুন native icon এবং OTA updater দুটোই build-এর মধ্যে যাচাই করা হয়।

## ঠিকানা

- OTA bundle: `https://github.com/Nurdevloper/MaarifulQuran_AutoUpdate/releases/download/ota-bundles/bundle.zip`
- Manifest: `https://nurdevloper.github.io/MaarifulQuran_AutoUpdate/version.json`
- স্বয়ংক্রিয় প্রকাশ: `Publish OTA Update`
- APK/IPA build: `Build Android APK and iOS IPA`

IPA-তে signing certificate থাকে না। Sideload করার সময় Apple signing-এর মেয়াদ শেষ হলে refresh করতে হতে পারে; এটি ওয়েব OTA update থেকে আলাদা।
