"use client";
import Link from "next/link";
import Image from "next/image";

export default function Header() {
  return (
    <header className="flex items-center justify-center px-4 py-3 bg-terminal text-neutral-300 relative">
      <Image
        src="/logo.png"
        alt="DuhTerminal Logo"
        width={250}
        height={200}
        className="opacity-90"
      />
      <Link
        href="https://sxul.xyz"
        target="_blank"
        className="absolute right-4 text-xs font-mono text-neutral-400 hover:text-neutral-100 transition"
      >
        by Saul
      </Link>
    </header>
  );
}
