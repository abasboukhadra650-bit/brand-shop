"use client";
import { useEffect } from "react";
import { useCart } from "@/lib/cart";
export default function ClearCart() {
  const { clear } = useCart();
  useEffect(() => { clear(); /* eslint-disable-next-line */ }, []);
  return null;
}
