import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface TestEmailRequest {
  to_email: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { to_email }: TestEmailRequest = await req.json();

    console.log("Sending test email to:", to_email);

    const resendApiKey = Deno.env.get("RESEND_API_KEY");

    if (!resendApiKey) {
      console.error("RESEND_API_KEY not configured");
      return new Response(
        JSON.stringify({ error: "RESEND_API_KEY belum dikonfigurasi" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    const smtpFromName = Deno.env.get("SMTP_FROM_NAME") || "Rumah Sehat Hobiis";

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Test Email</title>
      </head>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #A8D5BA, #A9D6E5); padding: 20px; border-radius: 10px; text-align: center;">
          <h1 style="color: #1a5f3c; margin: 0;">✅ Test Email Berhasil!</h1>
        </div>
        <div style="padding: 20px; background: #f9f9f9; border-radius: 10px; margin-top: 20px;">
          <p>Halo,</p>
          <p>Email ini adalah test untuk memastikan konfigurasi email Anda sudah benar.</p>
          <p>Jika Anda menerima email ini, berarti pengaturan email sudah berfungsi dengan baik!</p>
          <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
          <p style="color: #666; font-size: 12px;">
            Email dikirim dari: ${smtpFromName}<br>
            Waktu: ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB
          </p>
        </div>
      </body>
      </html>
    `;

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${resendApiKey}`,
      },
      body: JSON.stringify({
        from: `${smtpFromName} <onboarding@resend.dev>`,
        to: [to_email],
        subject: '🧪 Test Email - Konfigurasi Email Berhasil',
        html: htmlContent,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      console.error("Resend API error:", data);
      throw new Error(data.message || "Failed to send email");
    }

    console.log("Test email sent successfully:", data);

    return new Response(
      JSON.stringify({ success: true, message: "Email test berhasil dikirim!" }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error sending test email:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Gagal mengirim email test" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
