"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  FaBolt,
  FaBuilding,
  FaCalendarAlt,
  FaChartBar,
  FaDonate,
  FaGamepad,
  FaHeart,
  FaHome,
  FaShieldAlt,
  FaSignOutAlt,
  FaUserAlt,
  FaUsers,
} from "react-icons/fa";
import logo from "@/assets/logo-header.png";

const LINKS = [
  { href: "/dashboard", label: "Dashboard", Icon: FaHome },
  { href: "/quizzes", label: "Quizzes", Icon: FaGamepad },
  { href: "/evenements", label: "Events", Icon: FaCalendarAlt },
  { href: "/ranking", label: "Ranking", Icon: FaChartBar },
  { href: "/reward", label: "Rewards", Icon: FaDonate },
  { href: "/sponsors", label: "Sponsors", Icon: FaHeart },
  { href: "/associations", label: "Associations", Icon: FaBuilding },
  { href: "/utilisateurs", label: "Users", Icon: FaUsers },
  { href: "/roles", label: "Roles", Icon: FaShieldAlt },
  { href: "/profile", label: "Profile", Icon: FaUserAlt },
  { href: "/lightning", label: "Wallet", Icon: FaBolt },
];

interface Props {
  title: string;
  /** Buttons shown next to the title. */
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export default function AdminShell({ title, actions, children }: Props) {
  const pathname = usePathname() ?? "";

  return (
    <div className="admin">
      <nav className="admin-nav" aria-label="Administration">
        <Link href="/" className="admin-logo">
          <Image src={logo} alt="Sat Square, home" width={170} priority />
        </Link>
        {LINKS.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            title={label}
            aria-label={label}
            aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined}
          >
            <Icon aria-hidden />
            <span>{label}</span>
          </Link>
        ))}
        <button type="button" title="Sign out" aria-label="Sign out" onClick={() => signOut({ callbackUrl: "/" })}>
          <FaSignOutAlt aria-hidden />
          <span>Sign out</span>
        </button>
      </nav>
      <main className="admin-main">
        <header className="admin-head">
          <h1>{title}</h1>
          {actions}
        </header>
        {children}
      </main>
    </div>
  );
}
