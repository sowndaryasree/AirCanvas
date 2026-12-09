# 🎨 AirCanvas — Mid-Air Hand Gesture Drawing App

**AirCanvas** is a real-time computer vision drawing application powered by **MediaPipe Hands** and **HTML5 Canvas** (alongside a standalone Python + OpenCV desktop version). Track your index and middle fingers through any laptop or mobile browser camera to draw, switch colors, erase, and save PNG artwork directly in mid-air.

🔗 **Live Demo:** [aircanvassystem.vercel.app](https://aircanvassystem.vercel.app)

---

## ✨ Key Features

- **☝️ Gesture-Controlled Drawing & Erasing:** Raise your **index finger** alone to draw smooth strokes in **Lavender**, **Sky Blue**, **Soft Red**, or **Peach**, or switch to the **Eraser** tool.
- **✌️ Mid-Air Color Picker:** Raise **index + middle fingers** together and hover over the top palette bar to switch colors hands-free (or tap/click any swatch directly).
- **📱 Mobile & Multi-Camera Support:** Responsive dark UI with a **Flip Camera** toggle to switch seamlessly between front selfie and rear cameras on phones and tablets.
- **📸 Instant PNG Export & Controls:** Toggle the MediaPipe 21-point hand skeleton overlay (`Skeleton: ON/OFF`), clear the canvas (`C` key or button), and export your artwork as a PNG with one click.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Web Application** | HTML5 Canvas, CSS3 (Responsive Dark UI), Vanilla JavaScript |
| **Hand Tracking (Web)** | MediaPipe Hands JS (`@mediapipe/hands`), WebRTC (`getUserMedia`) |
| **Desktop Script** | Python 3, OpenCV (`cv2`), MediaPipe, NumPy (`air_canvas.py`) |
| **Deployment** | Vercel |

---

## 📁 Project Structure

```text
AirCanvas/
├── index.html       # Main responsive web interface & MediaPipe CDN scripts
├── style.css        # Dark minimal UI, palette swatches & mobile layout
├── app.js           # Real-time hand landmark tracking, drawing & camera flip logic
├── favicon.svg      # Custom AirCanvas vector icon
├── air_canvas.py    # Standalone Python + OpenCV desktop version
└── README.md        # Project documentation
