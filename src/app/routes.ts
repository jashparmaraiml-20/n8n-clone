import { createBrowserRouter } from "react-router-dom";
import { Dashboard } from "./pages/Dashboard";
import { WorkspaceCreation } from "./pages/WorkspaceCreation";
import { Canvas } from "./pages/Canvas";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Dashboard,
  },
  {
    path: "/workspace/:id",
    Component: WorkspaceCreation,
  },
  {
    path: "/workspace/:id/canvas",
    Component: Canvas,
  },
]);
