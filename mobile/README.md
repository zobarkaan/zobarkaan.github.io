# Cosmivore mobil

Oyunun kendisi `../planet` klasöründedir. Bu klasör onu Android ve iOS uygulamasına paketler.
Oyun değişince `npm run sync` yeterlidir.

Gerekenler: Node 22+, Android için Android Studio, iOS için Mac ve Xcode 26+.

```
npm install
npm run android    # denemelik APK: android/app/build/outputs/apk/debug/app-debug.apk
npm run bundle     # Google Play paketi: android/app/build/outputs/bundle/release/app-release.aab
npx cap open ios   # Xcode'da aç, hesabını seç, Archive
```

Google Play paketini imzalamak için `android/keystore.properties` oluştur (depoya eklenmez):

```
storeFile=/tam/yol/anahtar.jks
storePassword=...
keyAlias=...
keyPassword=...
```

Her yeni sürümde `android/app/build.gradle` içindeki `versionCode` bir artmalıdır.
