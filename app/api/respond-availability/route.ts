import { NextRequest, NextResponse } from "next/server";

const BASE_URL = "https://api.avapp.in/";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { product_id, status } = body;

    if (!product_id || !status) {
      return NextResponse.json({ error: "Missing product_id or status" }, { status: 400 });
    }

    // Get token from Authorization header (sent by client)
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized - No token" }, { status: 401 });
    }
    const token = authHeader.replace("Bearer ", "");

    const res = await fetch(`${BASE_URL}respond-availability`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({ product_id, status })
    });

    if (res.ok) {
      return NextResponse.json({ success: true });
    } else {
      const error = await res.json().catch(() => ({ error: "Failed to update stock" }));
      return NextResponse.json(error, { status: res.status });
    }
  } catch (e) {
    console.error("Error in respond-availability:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}