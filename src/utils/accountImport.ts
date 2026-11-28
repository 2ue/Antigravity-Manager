/** Parse onboarding input without accepting truncated tokens from malformed JSON. */
export function parseAccountImport(input: string): string[] {
    if (!input.trim() || new TextEncoder().encode(input).length > 2 * 1024 * 1024) {
        throw new Error('请提供不超过 2 MiB 的 JSON 或 RT 文本');
    }
    const tokens: string[] = [];
    const trimmed = input.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        let value: unknown;
        try {
            value = JSON.parse(trimmed);
        } catch {
            throw new Error('JSON 格式错误，请检查文件内容');
        }
        const collect = (item: unknown, depth: number): void => {
            if (depth > 12) throw new Error('JSON 嵌套过深');
            if (Array.isArray(item)) {
                for (const child of item) collect(child, depth + 1);
            } else if (item !== null && typeof item === 'object') {
                for (const [key, child] of Object.entries(item)) {
                    if (key === 'refresh_token' || key === 'refreshToken') {
                        if (typeof child !== 'string') throw new Error('refresh_token 必须为字符串');
                        tokens.push(child.trim());
                    } else {
                        collect(child, depth + 1);
                    }
                }
            }
        };
        collect(value, 0);
    } else {
        for (const [index, raw] of trimmed.split(/\r?\n/).entries()) {
            const line = raw.trim();
            if (!line || line.startsWith('#')) continue;
            const token = line.replace(/^refresh_token\s*=\s*/, '').replace(/^(['"])(.*)\1$/, '$2');
            if (!/^1\/\/[A-Za-z0-9_-]{20,500}$/.test(token)) {
                throw new Error(`RT 文本第 ${index + 1} 行格式错误`);
            }
            tokens.push(token);
        }
    }
    if (tokens.some(token => !/^1\/\/[A-Za-z0-9_-]{20,500}$/.test(token))) {
        throw new Error('JSON 中含无效的 refresh_token');
    }
    const unique = [...new Set(tokens)];
    if (!unique.length || unique.length > 100) throw new Error('每次支持 1 至 100 个不同的账号');
    return unique;
}
