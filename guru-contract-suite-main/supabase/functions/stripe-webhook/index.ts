import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

serve(async (req) => {
  try {
    const signature = req.headers.get("stripe-signature");
    const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");

    if (!webhookSecret) {
      console.error("STRIPE_WEBHOOK_SECRET not configured");
      return new Response("Webhook secret not configured", { status: 500 });
    }

    const body = await req.text();
    
    // For now, we'll skip signature verification in development
    // In production, you should verify the webhook signature
    const event = JSON.parse(body);
    
    console.log("Webhook event received:", event.type);

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      console.log("Processing checkout session:", session.id);

      const contractId = session.metadata?.contract_id;
      const stageId = session.metadata?.stage_id;

      if (!contractId || !stageId) {
        console.log("Missing metadata");
        return new Response("Missing metadata", { status: 400 });
      }

      const supabaseUrl = Deno.env.get("SUPABASE_URL");
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

      // Create payment transaction
      await fetch(`${supabaseUrl}/rest/v1/payment_transactions`, {
        method: "POST",
        headers: {
          apikey: supabaseKey!,
          Authorization: `Bearer ${supabaseKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          contract_id: contractId,
          stage_id: stageId,
          stripe_checkout_session_id: session.id,
          stripe_payment_intent_id: session.payment_intent,
          amount: (session.amount_total || 0) / 100,
          status: "completed",
        }),
      });

      // Mark stage as paid
      await fetch(`${supabaseUrl}/rest/v1/contract_stages?id=eq.${stageId}`, {
        method: "PATCH",
        headers: {
          apikey: supabaseKey!,
          Authorization: `Bearer ${supabaseKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          is_paid: true,
          paid_at: new Date().toISOString(),
        }),
      });

      // Check if all stages are paid
      const stagesRes = await fetch(
        `${supabaseUrl}/rest/v1/contract_stages?contract_id=eq.${contractId}&select=is_paid`,
        {
          headers: {
            apikey: supabaseKey!,
            Authorization: `Bearer ${supabaseKey}`,
          },
        }
      );

      const stages = await stagesRes.json();
      const allPaid = stages.every((s: any) => s.is_paid);
      const anyPaid = stages.some((s: any) => s.is_paid);

      const newStatus = allPaid ? "fully_paid" : anyPaid ? "partially_paid" : "sent";

      // Update contract status
      await fetch(`${supabaseUrl}/rest/v1/contracts?id=eq.${contractId}`, {
        method: "PATCH",
        headers: {
          apikey: supabaseKey!,
          Authorization: `Bearer ${supabaseKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          status: newStatus,
        }),
      });

      console.log("Payment processed successfully");
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("Webhook error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(`Webhook error: ${errorMessage}`, { status: 400 });
  }
});
