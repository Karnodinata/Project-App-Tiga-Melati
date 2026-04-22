// supabase/functions/send-schedule-reminders/index.ts

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Header untuk keamanan, wajib ada
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Menangani preflight request untuk CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Buat koneksi ke Supabase dengan hak akses admin (aman dilakukan di Edge Function)
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Tentukan rentang waktu: dari sekarang sampai 15 menit ke depan
    const now = new Date();
    const futureTime = new Date(now.getTime() + 15 * 60000); // 15 menit dari sekarang

    // Ambil jadwal yang akan datang beserta data peserta dan token notifikasinya
    // Pastikan relasi Anda sudah benar: tb_jadwal -> tb_kelas -> tb_peserta -> tb_user -> tb_push_tokens
    const { data: schedules, error: scheduleError } = await supabaseAdmin
      .from('tb_jadwal')
      .select(`
        keterangan,
        waktu_kursus,
        tb_kelas (
          id_kelas,
          tb_peserta (
            id_peserta,
            tb_user (
              id,
              tb_push_tokens ( token )
            )
          )
        )
      `)
      .gte('waktu_kursus', now.toISOString())
      .lte('waktu_kursus', futureTime.toISOString());
    
    if (scheduleError) throw scheduleError;

    const notifications: any[] = [];
    
    // Loop melalui setiap jadwal untuk mengumpulkan token tujuan
    for (const schedule of schedules) {
      const participants = schedule.tb_kelas?.tb_peserta || [];
      for (const participant of participants) {
        const tokens = participant.tb_user?.tb_push_tokens || [];
        for (const token of tokens) {
          if (token.token) {
            notifications.push({
              to: token.token,
              sound: 'default',
              title: '🔔 Pengingat Kelas!',
              body: `${schedule.keterangan} akan dimulai pada pukul ${new Date(schedule.waktu_kursus).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })} WIB.`,
              data: {
                url: `/lihatJadwal` // Arahkan ke halaman jadwal saat notif di-klik
              }
            });
          }
        }
      }
    }
    
    // Jika ada notifikasi yang perlu dikirim, kirim ke server Expo
    if (notifications.length > 0) {
      // Hilangkan duplikat token jika satu user punya banyak token (jarang terjadi tapi untuk keamanan)
      const uniqueNotifications = notifications.filter((v,i,a)=>a.findIndex(t=>(t.to === v.to))===i);

      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Accept-encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(uniqueNotifications),
      });

      const result = await response.json();
      console.log('Push notification result:', result);
    }

    return new Response(JSON.stringify({ message: `Checked schedules and sent ${notifications.length} notifications.` }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});