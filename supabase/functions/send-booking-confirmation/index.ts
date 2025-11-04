import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface BookingEmailRequest {
  customerName: string;
  customerEmail: string;
  serviceName: string;
  bookingDate: string;
  bookingTime: string;
  websiteName: string;
  notes?: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { 
      customerName, 
      customerEmail, 
      serviceName, 
      bookingDate, 
      bookingTime,
      websiteName,
      notes 
    }: BookingEmailRequest = await req.json();

    console.log("Sending booking confirmation to:", customerEmail);

    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .booking-details { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .detail-row { padding: 10px 0; border-bottom: 1px solid #eee; }
            .detail-row:last-child { border-bottom: none; }
            .label { font-weight: bold; color: #667eea; }
            .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>✓ Booking Berhasil!</h1>
            </div>
            <div class="content">
              <p>Halo <strong>${customerName}</strong>,</p>
              <p>Terima kasih telah melakukan booking di ${websiteName}. Berikut adalah detail booking Anda:</p>
              
              <div class="booking-details">
                <div class="detail-row">
                  <span class="label">Layanan:</span> ${serviceName}
                </div>
                <div class="detail-row">
                  <span class="label">Tanggal:</span> ${new Date(bookingDate).toLocaleDateString('id-ID', { 
                    weekday: 'long', 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </div>
                <div class="detail-row">
                  <span class="label">Waktu:</span> ${bookingTime}
                </div>
                ${notes ? `<div class="detail-row"><span class="label">Catatan:</span> ${notes}</div>` : ''}
              </div>

              <p><strong>Status:</strong> Menunggu Konfirmasi</p>
              <p>Kami akan segera menghubungi Anda untuk konfirmasi lebih lanjut.</p>
              <p>Jika Anda memiliki pertanyaan, jangan ragu untuk menghubungi kami.</p>
            </div>
            <div class="footer">
              <p>${websiteName}<br>
              Email ini dikirim secara otomatis, mohon tidak membalas email ini.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: `${websiteName} <onboarding@resend.dev>`,
        to: [customerEmail],
        subject: `Konfirmasi Booking - ${websiteName}`,
        html: emailHtml,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      console.error("Resend API error:", data);
      throw new Error(data.message || "Failed to send email");
    }

    console.log("Email sent successfully:", data);

    return new Response(JSON.stringify(data), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-booking-confirmation function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
