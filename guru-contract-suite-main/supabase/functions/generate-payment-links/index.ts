import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { contractId } = await req.json();
    
    if (!contractId) {
      throw new Error("Contract ID is required");
    }

    console.log("Generating payment links for contract:", contractId);

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) {
      throw new Error("STRIPE_SECRET_KEY not configured");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY");

    // Fetch contract
    const contractRes = await fetch(
      `${supabaseUrl}/rest/v1/contracts?id=eq.${contractId}&select=*`,
      {
        headers: {
          apikey: supabaseKey!,
          Authorization: `Bearer ${supabaseKey}`,
        },
      }
    );

    const contracts = await contractRes.json();
    if (!contracts || contracts.length === 0) {
      throw new Error("Contract not found");
    }
    const contract = contracts[0];

    // Fetch stages
    const stagesRes = await fetch(
      `${supabaseUrl}/rest/v1/contract_stages?contract_id=eq.${contractId}&order=order_index.asc&select=*`,
      {
        headers: {
          apikey: supabaseKey!,
          Authorization: `Bearer ${supabaseKey}`,
        },
      }
    );

    const stages = await stagesRes.json();
    if (!stages || stages.length === 0) {
      throw new Error("No stages found");
    }

    console.log(`Found ${stages.length} stages`);

    // Create Stripe payment links for each stage
    for (const stage of stages) {
      if (stage.stripe_payment_link_id) {
        console.log(`Stage ${stage.id} already has payment link`);
        continue;
      }

      // Calculate amount in cents
      let amount = Math.round(stage.cost * 100);
      if (contract.include_vat) {
        amount = Math.round(amount * 1.2);
      }

      // Create product
      const productRes = await fetch("https://api.stripe.com/v1/products", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          name: `${contract.reference_number} - ${stage.title}`,
          description: stage.description || "",
          "metadata[contract_id]": contractId,
          "metadata[stage_id]": stage.id,
        }),
      });

      const product = await productRes.json();
      console.log("Product created:", product.id);

      // Create price
      const priceRes = await fetch("https://api.stripe.com/v1/prices", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          product: product.id,
          unit_amount: amount.toString(),
          currency: "gbp",
        }),
      });

      const price = await priceRes.json();
      console.log("Price created:", price.id);

      // Create payment link
      const paymentLinkRes = await fetch("https://api.stripe.com/v1/payment_links", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          "line_items[0][price]": price.id,
          "line_items[0][quantity]": "1",
          "metadata[contract_id]": contractId,
          "metadata[stage_id]": stage.id,
          "after_completion[type]": "redirect",
          "after_completion[redirect][url]": `${req.headers.get("origin")}/contract/${contractId}/payment?success=true`,
        }),
      });

      const paymentLink = await paymentLinkRes.json();
      console.log("Payment link created:", paymentLink.id);

      // Update stage with payment link
      await fetch(`${supabaseUrl}/rest/v1/contract_stages?id=eq.${stage.id}`, {
        method: "PATCH",
        headers: {
          apikey: supabaseKey!,
          Authorization: `Bearer ${supabaseKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          stripe_payment_link_id: paymentLink.id,
        }),
      });
    }

    const paymentPageUrl = `${req.headers.get("origin")}/contract/${contractId}/payment`;

    return new Response(
      JSON.stringify({
        success: true,
        paymentPageUrl,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    console.error("Error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
