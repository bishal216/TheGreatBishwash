import React from "react";
import { Button } from "@/components/Button"; // Adjust the path based on your project structure

export const Navbar: React.FC = () => {
  return (
    <header className="w-full border-b border-border bg-background text-foreground">
      <div className="mx-auto w-full max-w-[1536px] px-4 sm:px-8 py-4 flex items-center justify-between">
        {/* Logo */}
        <a href="/" className="font-display text-xl font-bold">
          The Great Bishwash
        </a>

        {/* Action Buttons */}
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm">
            Feedback
          </Button>
        </div>
      </div>
    </header>
  );
};
