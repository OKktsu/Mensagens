import React from "react";
import ReactDOM from "react-dom/client";

import { App } from "./App";
import "./styles/global.css";
import "./styles/chat.css";
import "./styles/theme.css";
import { startAtmosphere } from "./utils/atmosphere";

startAtmosphere();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
