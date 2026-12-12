"use client";
import Link from "next/link";
import { useCart } from "@/lib/cart";
export default function CartLink() {
  const { count } = useCart();
  return <Link href="/cart" className="relative font-medium">Cart{count > 0 && <span className="ml-1 bg-brand text-white text-xs rounded-full px-2 py-0.5">{count}</span>}</Link>;
}
