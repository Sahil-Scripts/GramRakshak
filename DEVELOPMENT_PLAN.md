# Gram₹akshak Development Plan (Phase 2)

This is the exact blueprint to rip out the hackathon mock data and build a real, scalable production system. Work is divided into 4 isolated lanes to prevent Git merge conflicts.

---

## 🏗️ 1. Backend & Database Engineer (The Plumber)-Anichuda
**Git Branch:** `git checkout -b feature/backend`
**Folder:** `/backend`

**Your Goal:** Replace in-memory dictionaries with a real PostgreSQL database and connect real SMS gateways.
1. **Remove Redis Fallbacks**: Delete the mock classes in `redis_cache.py`. Connect to a real local Redis container.
2. **Setup SQLAlchemy**: Create `models.py`. Build proper relational tables for `Users`, `Transactions`, `Agents`, and `Alerts`.
3. **Authentication**: Fix `auth.py`. Write a POST `/register` and `/login` endpoint that actually hashes passwords (using `passlib` and `bcrypt`) and generates real, cryptographically signed JWTs instead of the `demo-token` bypass.
4. **Live SMS Alerts**: In `alerts.py`, integrate the MSG91 or Twilio API SDK. When a score > 0.85 hits, physically dispatch an SMS to the user's registered phone number.

---

## 🧠 2. Deep Learning / ML Engineer (The Brain)-Sohail
**Git Branch:** `git checkout -b feature/ml-engine`
**Folder:** `/ml_pipeline` (Create this new folder)

**Your Goal:** Trash the mathematical heuristic rules and build a real Isolation Forest / Autoencoder that compiles to a mobile `.tflite` file.
1. **Acquire Data**: Download the Kaggle "PaySim" or "Credit Card Fraud Detection" dataset (multi-gigabyte csv).
2. **Train the Base Model**: Write a Jupyter notebook `train_base_model.ipynb`. Clean the data, scale amounts, and train a `Scikit-Learn` Isolation Forest or a `TensorFlow` Neural Network. 
3. **Quantize to TFLite**: Once trained, convert and compress the model into a `< 1MB` `.tflite` file. This is critical for offline mobile edge-computing. Give this file to the Mobile Developer.
4. **Federated Aggregation Server**: Setup `Flower` (`pip install flwr`). Write `server.py` that listens on port 5040 for the mobile apps to send back their locally trained weights every night mathematically average them (FedAvg algorithm).

---

## 📱 3. Native Mobile Developer (The Edge)-Sohen
**Git Branch:** `git checkout -b feature/mobile-app`
**Folder:** `/mobile` (Create this folder outside dashboard)

**Your Goal:** Delete the React `PhoneSimulator.jsx` entirely and build a real Android/iOS app.
1. **Initialize Flutter/React Native**: Run `flutter create mobile` or `npx react-native init mobile`.
2. **Real Permissions**: Request actual OS-level contact book permissions. Write logic: if the target UPI ID is not in the phone's Contact list -> `is_new_payee = true`.
3. **Offline TFLite Inference**: Inject the `.tflite` file the ML Engineer gave you natively into the app. When "Pay" is clicked, run the TensorFlow Lite scoring algorithm *locally, completely offline* using the device CPU. 
4. **Local Biometrics**: Integrate iOS FaceID / Android Fingerprint APIs before sending the final encrypted transaction payload to the backend.

---

## 🖥️ 4. React Frontend Engineer (The Dashboard)-Shevani
**Git Branch:** `git checkout -b feature/dashboard`
**Folder:** `/dashboard`

**Your Goal:** Tie the React Admin UI directly to the live PostgreSQL tables and add real mapping logic.
1. **API Integration**: Delete the hardcoded arrays across `AlertsPage.jsx` and `Overview.jsx`. Use `axios` or `React Query` to `GET /alerts` from the real backend.
2. **Live Geo-Tracking**: Update the Leaflet JS map in `Overview.jsx`. When an alert payload arrives via WebSockets, parse its Longitude/Latitude and render a physical red pulsating marker exactly on the Karnataka grid map.
3. **Automated Exports**: In `RBIReports.jsx`, install `jspdf` and `html2canvas`. Write a function so that clicking the "Export PDF" button actually takes a live snapshot of the graphs, formats it into an A4 document, and downloads it.

---

## 🔄 Git Integration Strategy (Friday Night)
You are working on totally separate folders/files. When you are done, here is how you merge without exploding:

1. **Commit your work:**
   ```bash
   git add .
   git commit -m "Finished my component"
   git push origin feature/your-branch-name
   ```
2. **Open a Pull Request:** Go to GitHub and merge your branch into `main`.
3. **Resolve Fast-Forwards:** Because the Backend engineered the `/fraud` endpoint and the Dashboard engineered the HTTP fetching hook, the integration is instantaneous. The Dashboard will consume the live SQL data on Saturday morning seamlessly.
