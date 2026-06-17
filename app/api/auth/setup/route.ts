import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { name, email, password } = await request.json();

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Name, email, and password are required" },
        { status: 400 },
      );
    }

    // Use service role key for admin operations
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      },
    );

    // Check if any admin already exists
    const { count } = await supabaseAdmin
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("role", "admin")
      .eq("is_super_admin", true);

    if (count && count > 0) {
      return NextResponse.json(
        { error: "Super admin already exists" },
        { status: 400 },
      );
    }

    // Create the user via admin API (bypasses trigger, no email confirmation)
    const { data: userData, error: createError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          name: name,
          role: "admin",
          is_super_admin: true,
        },
      });

    if (createError) {
      return NextResponse.json({ error: createError.message }, { status: 400 });
    }

    if (!userData.user) {
      return NextResponse.json(
        { error: "Failed to create user" },
        { status: 500 },
      );
    }

    // The trigger should have created the profile; update it with admin role
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .update({
        name: name,
        role: "admin",
        is_super_admin: true,
        is_active: true,
      })
      .eq("id", userData.user.id);

    if (profileError) {
      // If update failed, insert fresh
      const { error: insertError } = await supabaseAdmin
        .from("profiles")
        .insert({
          id: userData.user.id,
          name: name,
          email,
          role: "admin",
          is_super_admin: true,
          is_active: true,
        });

      if (insertError) {
        return NextResponse.json(
          { error: insertError.message },
          { status: 500 },
        );
      }
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Setup API error:", err);
    const message =
      err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
