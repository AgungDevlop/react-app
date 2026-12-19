import React, { Suspense, lazy } from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import { RouterProvider, createBrowserRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { LanguageProvider } from "./context/LanguageContext.tsx";

import Layout from "./Layout/Layout.tsx";
import { Home } from "./pages/Home.tsx";

// Code-split secondary pages & heavy 3D room bundle for fast PageSpeed / FCP / LCP!
const Contact = lazy(() => import("./pages/Contact.tsx").then((m) => ({ default: m.Contact })));
const Skills = lazy(() => import("./pages/Skills.tsx").then((m) => ({ default: m.Skills })));
const Hobbies = lazy(() => import("./pages/Hobbies.tsx").then((m) => ({ default: m.Hobbies })));
const Projects = lazy(() => import("./pages/Projects.tsx").then((m) => ({ default: m.Projects })));
const Education = lazy(() => import("./pages/Education.tsx").then((m) => ({ default: m.Education })));
const Testimonials = lazy(() =>
  import("./pages/Testimonials.tsx").then((m) => ({ default: m.Testimonials }))
);
const Room3D = lazy(() => import("./pages/Room3D.tsx").then((m) => ({ default: m.Room3D })));
const Privacy = lazy(() => import("./pages/Privacy.tsx"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));

const routeFallback = (
  <div
    className="min-h-[50vh] flex items-center justify-center text-xs font-mono text-slate-400"
    role="status"
    aria-live="polite"
  >
    Loading...
  </div>
);

const withSuspense = (node: React.ReactNode) => (
  <Suspense fallback={routeFallback}>{node}</Suspense>
);

const currentPath = window.location.pathname;
if (currentPath.endsWith("index.html")) {
  const newPath = currentPath.replace(/index\.html$/, "") || "/";
  window.history.replaceState({}, "", newPath);
}

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: "contact", element: withSuspense(<Contact />) },
      { path: "skills", element: withSuspense(<Skills />) },
      { path: "hobbies", element: withSuspense(<Hobbies />) },
      { path: "projects", element: withSuspense(<Projects />) },
      { path: "education", element: withSuspense(<Education />) },
      { path: "testimonials", element: withSuspense(<Testimonials />) },
      { path: "room", element: withSuspense(<Room3D />) },
      { path: "privacy", element: withSuspense(<Privacy />) },
      { path: "*", element: withSuspense(<NotFound />) },
    ],
  },
]);

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <HelmetProvider>
      <LanguageProvider>
        <RouterProvider router={router} />
      </LanguageProvider>
    </HelmetProvider>
  </React.StrictMode>
);
