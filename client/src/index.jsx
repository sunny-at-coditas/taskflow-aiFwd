import React from "react";
import ReactDOM from "react-dom/client";
import "@coditas-ai/sunset-ui/styles.css";
import "@coditas-ai/sunset-ui/base.css";
import "./index.css";
import App from "./App.jsx";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
