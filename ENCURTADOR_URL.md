# Encurtador de URL - Documentação

## 📋 Visão Geral

O sistema de encurtador de URL permite criar links curtos personalizados para facilitar o compartilhamento e rastreamento de URLs longas.

## 🚀 Funcionalidades

### 1. **Criar URL Curta**
- Insira a URL original completa
- Adicione um título descritivo (opcional)
- Defina um código personalizado ou deixe o sistema gerar automaticamente
- Configure data de expiração (opcional)

### 2. **Gerenciar URLs**
- Visualize todas as URLs criadas em uma tabela organizada
- Veja estatísticas de cliques em tempo real
- Ative/desative URLs sem deletá-las
- Copie URLs curtas com um clique
- Delete URLs que não são mais necessárias

### 3. **Estatísticas**
- **Total de URLs**: Quantidade total de URLs criadas
- **URLs Ativas**: URLs atualmente disponíveis para redirecionamento
- **Total de Cliques**: Soma de todos os acessos às URLs
- **Com Expiração**: URLs que possuem data de expiração configurada

### 4. **Busca e Filtros**
- Busque por título, código ou URL original
- Resultados filtrados em tempo real

## 🔧 Configuração Técnica

### Banco de Dados (Supabase)

Execute a migração SQL localizada em:
```
/supabase/migrations/create_short_urls_table.sql
```

Isso criará:
- Tabela `short_urls` com todos os campos necessários
- Índices para performance otimizada
- Políticas RLS (Row Level Security) para segurança
- Função `increment_url_clicks` para rastreamento

### API de Redirecionamento

O endpoint `/api/redirect?code={short_code}` está configurado para:
1. Buscar a URL no banco de dados
2. Validar se está ativa e não expirada
3. Incrementar o contador de cliques
4. Redirecionar para a URL original

### Formato das URLs Curtas

```
https://seudominio.com/s/{codigo}
```

Exemplo:
```
https://steck.com.br/s/promo2026
```

## 🔐 Permissões

Por padrão, as seguintes roles têm acesso ao encurtador:
- ✅ **Super Admin**: Acesso total
- ✅ **Admin**: Acesso total
- ✅ **Gestor**: Acesso total
- ❌ **Membro**: Sem acesso
- ❌ **Parceiro**: Sem acesso

## 📊 Casos de Uso

### Marketing
- Criar links rastreáveis para campanhas
- Monitorar engajamento em diferentes canais
- URLs personalizadas para materiais impressos

### Vendas
- Links curtos para propostas comerciais
- Rastreamento de materiais enviados a clientes
- URLs fáceis de compartilhar em apresentações

### Comunicação Interna
- Links para documentos importantes
- URLs temporárias com expiração automática
- Compartilhamento simplificado de recursos

## 🛠️ Manutenção

### Limpeza de URLs Expiradas

Você pode criar uma rotina para limpar URLs expiradas:

```sql
DELETE FROM short_urls 
WHERE expires_at IS NOT NULL 
AND expires_at < NOW() 
AND is_active = false;
```

### Análise de Performance

Consulte as URLs mais acessadas:

```sql
SELECT short_code, title, original_url, clicks
FROM short_urls
ORDER BY clicks DESC
LIMIT 10;
```

## 🔗 Integração com Outros Sistemas

O sistema pode ser integrado com:
- Google Analytics (adicione parâmetros UTM nas URLs originais)
- CRM (rastreie cliques por cliente)
- Ferramentas de automação de marketing

## 📝 Notas Importantes

1. **Códigos Únicos**: Cada código curto deve ser único no sistema
2. **Validação**: URLs devem começar com http:// ou https://
3. **Segurança**: Políticas RLS garantem que apenas usuários autenticados possam criar/gerenciar URLs
4. **Performance**: Índices otimizados garantem redirecionamentos rápidos mesmo com milhares de URLs

## 🐛 Troubleshooting

### URL não redireciona
- Verifique se a URL está ativa
- Confirme que não expirou
- Valide se o código está correto

### Cliques não incrementam
- Verifique se a função `increment_url_clicks` foi criada corretamente
- Confirme as permissões do banco de dados

### Erro ao criar URL
- Verifique se o código já existe
- Confirme que a URL original é válida
- Valide as permissões do usuário
