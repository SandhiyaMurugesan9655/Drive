import { useEffect } from "react";

export default function Settings() {
  useEffect(() => {
    document.title = "Settings - Santhiya Drive";
  }, []);
  return (
    <main className="p-6" role="main" aria-label="Application settings">
      <h1 className="text-2xl font-normal mb-4">Settings</h1>
      <p className="text-muted-foreground">Configure your app preferences here. (Placeholder)</p>
    </main>
  );
}
