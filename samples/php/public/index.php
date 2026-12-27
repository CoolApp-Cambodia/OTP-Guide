<?php
declare(strict_types=1);

// Run: composer install && php -S 127.0.0.1:8000 -t public public/index.php
// Then open http://127.0.0.1:8000. Set COOLAPP_KEY_ID and COOLAPP_SECRET first.

use App\OtpController;
use CoolApp\Otp\Client;

require dirname(__DIR__) . '/vendor/autoload.php';

$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

// The sign-in page and component are shared with the Java sample (../web).
$static = ['/' => 'index.html', '/coolapp-otp.css' => 'coolapp-otp.css', '/coolapp-otp.js' => 'coolapp-otp.js'];
if ($method === 'GET' && isset($static[$path])) {
    $types = ['html' => 'text/html', 'css' => 'text/css', 'js' => 'text/javascript'];
    header('Content-Type: ' . $types[pathinfo($static[$path], PATHINFO_EXTENSION)] . '; charset=utf-8');
    readfile(dirname(__DIR__, 2) . '/web/' . $static[$path]);
    return;
}

if ($method === 'POST' && ($path === '/otp/start' || $path === '/otp/check')) {
    session_start(['cookie_httponly' => true, 'cookie_samesite' => 'Lax', 'use_strict_mode' => true]);
    $client = new Client(
        (string) getenv('COOLAPP_KEY_ID'),
        (string) getenv('COOLAPP_SECRET'),
        getenv('COOLAPP_URL') ?: 'https://otp.coolapp.com.kh',
    );
    $controller = new OtpController($client);
    $body = json_decode((string) file_get_contents('php://input'), true);
    [$status, $data] = $path === '/otp/start'
        ? $controller->start(is_array($body) ? $body : [])
        : $controller->check(is_array($body) ? $body : []);
    http_response_code($status);
    header('Content-Type: application/json');
    echo json_encode($data);
    return;
}

http_response_code(404);
