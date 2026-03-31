import { createBrowserRouter } from "react-router-dom";
import { Splash } from "../pages/Splash";
import { Landing } from "../pages/Landing";
import { Auth } from "../pages/Auth";
import { Dashboard } from "../pages/Dashboard";
import { Upload } from "../pages/Upload";
import { Processing } from "../pages/Processing";
import { Summary } from "../pages/Summary";
import { Report } from "../pages/Report";
import { Analytics } from "../pages/Analytics";
import { Saved } from "../pages/Saved";
import { Profile } from "../pages/Profile";
import { AppLayout } from "./layout";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Splash />,
  },
  {
    path: "/landing",
    element: <Landing />,
  },
  {
    path: "/auth",
    element: <Auth />,
  },
  {
    path: "/",
    element: <AppLayout />,
    children: [
      {
        path: "dashboard",
        element: <Dashboard />,
      },
      {
        path: "upload",
        element: <Upload />,
      },
      {
        path: "processing",
        element: <Processing />,
      },
      {
        path: "summary/:id",
        element: <Summary />,
      },
      {
        path: "report/:id",
        element: <Report />,
      },
      {
        path: "analytics",
        element: <Analytics />,
      },
      {
        path: "saved",
        element: <Saved />,
      },
      {
        path: "profile",
        element: <Profile />,
      },
    ],
  },
]);

