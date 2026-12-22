import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/logo-header.png";

export default function LogoHeader({ width = 300 }: { width?: number }) {
  return (
    <Link href="/" className="relative z-10">
      <Image src={logo} alt="Sat Square, home" width={width} priority />
    </Link>
  );
}
