
import { Bell, Store } from "lucide-react";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-10 flex h-[75px] items-center justify-end gap-6 border-b border-[#eee3d9] bg-white px-7">
      <button className="flex items-center gap-2 rounded border border-[#eee3d9] px-3 py-2 text-xs">
        <Store size={15} />
        Lihat Toko Live
      </button>

      <button className="relative">
        <Bell size={19} />
        <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[#8b0805]" />
      </button>

      <div className="flex items-center gap-3 border-l border-[#eee3d9] pl-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#8b0805] text-xs text-white">
          EV
        </div>

        <div>
          <p className="text-xs font-semibold">Eleanor Vance</p>
          <p className="text-[10px] text-[#897a70]">Super Admin</p>
        </div>
      </div>
    </header>
  );
}
