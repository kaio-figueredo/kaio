<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
const ASSEMBLY_KEY = 'd654d53d565271250b22cc82e62389e958d08cf5c84aab1d';

function stopAssembly(string $message, int $status = 400): void
{
    http_response_code($status);
    echo json_encode(['ok' => false, 'error' => $message]);
    exit;
}

if (!hash_equals(ASSEMBLY_KEY, (string) ($_GET['key'] ?? ''))) {
    stopAssembly('Chave inválida ou ausente.', 403);
}

$assetDir = __DIR__;
$partsDir = $assetDir . '/model-parts';
$models = [
    'pulmao-saudavel-vr.glb' => ['prefix' => 'healthy', 'count' => 2],
    'pulmao-danificado-vr.glb' => ['prefix' => 'damaged', 'count' => 5],
];
$assembled = [];

foreach ($models as $filename => $spec) {
    $temporary = $assetDir . '/' . $filename . '.assembling';
    $output = @fopen($temporary, 'wb');
    if ($output === false) {
        stopAssembly('Não foi possível gravar na pasta assets.', 500);
    }

    for ($i = 1; $i <= $spec['count']; $i++) {
        $partPath = sprintf('%s/%s-%02d.part', $partsDir, $spec['prefix'], $i);
        if (!is_file($partPath)) {
            fclose($output);
            @unlink($temporary);
            stopAssembly('Falta uma parte do arquivo: ' . basename($partPath));
        }
        $input = @fopen($partPath, 'rb');
        if ($input === false || stream_copy_to_stream($input, $output) === false) {
            if (is_resource($input)) fclose($input);
            fclose($output);
            @unlink($temporary);
            stopAssembly('Falha ao juntar as partes de ' . $filename, 500);
        }
        fclose($input);
    }
    fclose($output);

    $size = filesize($temporary);
    $input = @fopen($temporary, 'rb');
    $header = $input ? fread($input, 12) : false;
    if ($input) fclose($input);
    $declaredSize = is_string($header) && strlen($header) === 12
        ? (unpack('Vsize', substr($header, 8, 4))['size'] ?? 0)
        : 0;
    if (!is_string($header) || substr($header, 0, 4) !== 'glTF' || $declaredSize !== $size) {
        @unlink($temporary);
        stopAssembly('O arquivo recomposto falhou na validação: ' . $filename);
    }
    if (!@rename($temporary, $assetDir . '/' . $filename)) {
        @unlink($temporary);
        stopAssembly('Não foi possível finalizar ' . $filename, 500);
    }
    $assembled[] = ['file' => $filename, 'bytes' => $size];
}

foreach ($models as $spec) {
    for ($i = 1; $i <= $spec['count']; $i++) {
        @unlink(sprintf('%s/%s-%02d.part', $partsDir, $spec['prefix'], $i));
    }
}
@rmdir($partsDir);
@unlink(__FILE__);
echo json_encode(['ok' => true, 'message' => 'Modelos montados e validados. Arquivos temporários removidos.', 'files' => $assembled]);
