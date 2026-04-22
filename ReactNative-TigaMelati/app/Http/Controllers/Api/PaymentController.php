<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use App\Models\Transaction;

class PaymentController extends Controller
{
    /**
     * Menangani notifikasi webhook dari Midtrans.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function handleWebhook(Request $request)
    {
        try {
            // Ambil data dari request
            $json = $request->all();
            $orderId = $json['order_id'] ?? null;
            $statusCode = $json['status_code'] ?? null;
            $grossAmount = $json['gross_amount'] ?? null;
            $signatureKey = $json['signature_key'] ?? null;
            $transactionStatus = $json['transaction_status'] ?? null;
            $fraudStatus = $json['fraud_status'] ?? null;

            // Validasi signature
            $serverKey = config('midtrans.server_key');
            $mySignatureKey = hash('sha512', $orderId . $statusCode . $grossAmount . $serverKey);

            if ($signatureKey !== $mySignatureKey) {
                Log::warning('Invalid signature from Midtrans for order: ' . $orderId);
                return response()->json(['message' => 'Invalid signature.'], 403);
            }

            // Cari transaksi
            $transaction = Transaction::where('order_id', $orderId)->first();
            if (!$transaction) {
                Log::warning('Transaction not found for order: ' . $orderId);
                return response()->json(['message' => 'Transaction not found.'], 440);
            }

            // Mapping status
            if ($transactionStatus == 'settlement') {
                $transaction->status = 'Lunas'; // Samakan dengan yang dicek frontend
            } else if ($transactionStatus == 'capture') {
                if ($fraudStatus == 'accept') {
                    $transaction->status = 'Lunas';
                } else {
                    $transaction->status = 'pending';
                }
            } else if ($transactionStatus == 'pending') {
                $transaction->status = 'pending';
            } else {
                $transaction->status = 'failed';
            }

            $transaction->save();

            Log::info("Webhook processed for order $orderId, status: $transactionStatus, fraud: $fraudStatus");

            return response()->json(['message' => 'Webhook successfully handled.']);
        } catch (\Exception $e) {
            Log::error('Webhook handling failed: ' . $e->getMessage());
            return response()->json(['message' => 'Internal server error during webhook processing.'], 500);
        }
    }
} 