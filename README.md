# PletorAI - AI-Powered Workflow Automation (n8n Clone)

PletorAI is a powerful, node-based workflow automation platform inspired by n8n, designed to streamline AI-driven content generation and complex logic orchestration. It uses the Google Gemini API for text, image, and video generation, providing a seamless visual interface for building sophisticated automation pipelines.

![PletorAI Banner](https://via.placeholder.com/1200x400.png?text=PletorAI+Workflow+Automation)

## 🚀 Features

- **Visual Workflow Builder**: Drag-and-drop interface powered by `@xyflow/react` for intuitive workflow design.
- **AI Integration** (Google Gemini API):
  - **Text**: `gemini-2.5-flash` / `gemini-2.5-pro` for scripts and assistants
  - **Images**: `gemini-3-pro-image` / `gemini-3.1-flash-image` (Nano Banana)
  - **Video**: `veo-3.1-generate-preview` / `veo-3.1-fast-generate-preview` / `veo-3.1-lite-generate-preview`
- **Node-Based Architecture**: Customizable nodes for triggers, actions, and logic.
- **Real-time Execution**: Watch your workflows run and monitor status in real-time.
- **Responsive Dashboard**: Modern UI built with Tailwind CSS 4.0 and Radix UI components.
- **Modern Tech Stack**: Built with React, TypeScript, Vite, and Node.js.

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS 4.0, Framer Motion, Radix UI.
- **Workflow Engine**: XYFlow (React Flow).
- **Backend**: Node.js (Express-like structure for API handling).
- **State Management**: Zustand.
- **Icons**: Lucide React.

## 📋 Prerequisites

Before you begin, ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v18 or higher)
- [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)

## ⚙️ Installation & Setup

1. **Clone the Repository**
   ```bash
   git clone https://github.com/jashparmaraiml-20/n8n-clone.git
   cd n8n-clone
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Environment Configuration**
   Create a `.env` file in the root directory and add your API key:
   ```env
   GEMINI_API_KEY=your_gemini_api_key
   PORT=3001
   ```
   Veo 3.1 video generation requires a **paid** Gemini API tier. Text and image models work on the free tier with usage limits.

4. **Run the Application**
   ```bash
   npm run dev
   ```
   This will start both the Vite development server (frontend) and the Node.js server (backend) concurrently.

## 🖥️ Usage

1. Open your browser and navigate to `http://localhost:5173` (or the port shown in your terminal).
2. Use the **Workspace** to create a new automation.
3. Drag nodes from the sidebar onto the canvas.
4. Connect nodes to define the logic flow.
5. Configure each node by clicking on it to open the settings panel.
6. Click **Execute** to run your workflow!

## 📂 Project Structure

- `src/`: Frontend React application.
  - `components/`: Reusable UI components.
  - `pages/`: Application pages (Dashboard, Canvas, etc.).
  - `hooks/`: Custom React hooks.
  - `store/`: Zustand state management.
- `server/`: Backend Node.js logic.
- `public/`: Static assets.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

Built with ❤️ by [Jash Parmar](https://github.com/jashparmaraiml-20)
