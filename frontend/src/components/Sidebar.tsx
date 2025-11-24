import Link from "next/link";

export default function Sidebar() {
  return (
    <aside className="w-64 border-r p-4 hidden md:block">
      <nav>
        <ul>
          <li>
            <Link href="/">Trang chủ</Link>
          </li>
          <li>
            <Link href="/dashboard/go-live">Go Live</Link>
          </li>
        </ul>
      </nav>
    </aside>
  );
}
