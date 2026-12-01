import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider, CssBaseline } from "@mui/material";
import { createTheme } from "@mui/material/styles";
import "./index.css";
import App from "./App";

const DISPLAY_FONT = '"Fredoka", ui-rounded, system-ui, sans-serif';

const theme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: "#a1d1b1",
      contrastText: "#1c2529",
    },
    background: {
      default: "#1c2529",
      paper: "#253238",
    },
    text: {
      primary: "#e8f3ec",
      secondary: "#9db3a6",
    },
    divider: "#34444b",
  },
  typography: {
    h1: { fontFamily: DISPLAY_FONT },
    h2: { fontFamily: DISPLAY_FONT },
    h3: { fontFamily: DISPLAY_FONT },
    h4: { fontFamily: DISPLAY_FONT },
    h5: { fontFamily: DISPLAY_FONT },
    h6: { fontFamily: DISPLAY_FONT },
  },
});

const root = document.getElementById("root");
if (!root) throw new Error("Root element not found");

createRoot(root).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  </StrictMode>,
);
