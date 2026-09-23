# CEET-CONNECT Mobile

```bash
flutter pub get
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000/api
```

Pour un téléphone physique, remplacez `10.0.2.2` par l’adresse IP locale de la machine exécutant l’API.

Avant la compilation Android/iOS, créez les plateformes si elles ne sont pas déjà présentes :

```bash
flutter create . --platforms=android,ios
```

Ajoutez ensuite l’autorisation caméra générée par `image_picker` : `CAMERA` dans `android/app/src/main/AndroidManifest.xml` et `NSCameraUsageDescription` dans `ios/Runner/Info.plist`.
