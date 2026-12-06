"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import { createClient } from "@/lib/supabase/client";
import { BrandWordmark } from "@/components/BrandLogo";
import { CoreButton, CoreIconButton } from "@/components/core/CoreButton";
import { CoreAlert, CoreSpinner } from "@/components/core/CoreFeedback";
import { CoreTextField } from "@/components/core/CoreInput";
import { getSiteUrl, siteConfig } from "@/lib/site-config";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const supabase = createClient();

    if (mode === "signin") {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError(signInError.message);
        setLoading(false);
        return;
      }

      router.push("/");
      router.refresh();
    } else {
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${getSiteUrl()}/`,
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        setLoading(false);
        return;
      }

      setMessage(
        "Account created. Check your email if confirmation is enabled, or sign in now.",
      );
      setMode("signin");
      setLoading(false);
    }
  }

  return (
    <Box
      component="main"
      sx={{
        minHeight: "100vh",
        bgcolor: "background.default",
        color: "text.primary",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        px: 2,
        py: 6,
      }}
    >
      <Card sx={{ width: "100%", maxWidth: 420 }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Box sx={{ mb: 3.5 }}>
            <Typography component="h1" className="visually-hidden">
              {siteConfig.name} — {siteConfig.tagline}
            </Typography>
            <BrandWordmark subtitle={siteConfig.tagline} size="lg" />
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 1.5, lineHeight: 1.6 }}
            >
              {mode === "signin"
                ? "Sign in to access your multi-app behavioral telemetry, user flows, and Core Web Vitals."
                : "Create an account to instrument your web apps with Pulse Analytics."}
            </Typography>
          </Box>

          <Box
            component="form"
            onSubmit={handleSubmit}
            sx={{ display: "flex", flexDirection: "column", gap: 2.25 }}
          >
            <CoreTextField
              id="email"
              name="email"
              type="email"
              label="Email address"
              required
              fullWidth
              size="medium"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              slotProps={{
                htmlInput: {
                  autoComplete: "username",
                  spellCheck: false,
                  enterKeyHint: "next",
                },
              }}
            />

            <CoreTextField
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              label="Password"
              required
              fullWidth
              size="medium"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              endAdornmentNode={
                <CoreIconButton
                  icon={showPassword ? "eyeOff" : "eye"}
                  size="small"
                  edge="end"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                />
              }
              slotProps={{
                htmlInput: {
                  autoComplete:
                    mode === "signin" ? "current-password" : "new-password",
                  enterKeyHint: "done",
                  minLength: 6,
                },
              }}
            />

            {error && <CoreAlert severity="error">{error}</CoreAlert>}
            {message && <CoreAlert severity="success">{message}</CoreAlert>}

            <CoreButton
              type="submit"
              variant="contained"
              size="large"
              fullWidth
              disabled={loading}
              startIcon={loading ? <CoreSpinner size={16} /> : undefined}
            >
              {mode === "signin" ? "Sign In" : "Create Account"}
            </CoreButton>
          </Box>

          <Divider sx={{ my: 3 }} />

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ textAlign: "center" }}
          >
            {mode === "signin" ? "Need an account?" : "Already have an account?"}{" "}
            <Button
              type="button"
              variant="text"
              size="small"
              onClick={() => {
                setMode(mode === "signin" ? "signup" : "signin");
                setError(null);
                setMessage(null);
              }}
              sx={{ minWidth: 0, px: 0.75, verticalAlign: "baseline" }}
            >
              {mode === "signin" ? "Create Account" : "Sign In"}
            </Button>
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
