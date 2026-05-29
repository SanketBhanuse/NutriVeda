import "./globals.css";
import AuthProvider from "@/components/auth/AuthProvider";
import ToastProvider from "@/components/ui/Toast";

export const metadata = {
  title: "NutriVeda - Smart Nutrition Management",
  description:
    "NutriVeda helps doctors create personalized AI-powered diet charts for patients. Manage patients, generate nutrition plans, and track health — all in one platform.",
  keywords: "nutrition, diet, health, doctor, patient, diet chart, AI",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
