#!/bin/bash

# 🚀 Script de Deploy Automático para Vercel
# Execute: bash deploy.sh

echo "🚀 Iniciando processo de deploy..."
echo ""

# Verificar se há mudanças
if [[ -n $(git status -s) ]]; then
    echo "📝 Adicionando arquivos modificados..."
    git add .
    
    echo "💾 Criando commit..."
    read -p "Digite a mensagem do commit (ou pressione Enter para usar a padrão): " commit_msg
    
    if [ -z "$commit_msg" ]; then
        commit_msg="Update: Deploy automático $(date '+%Y-%m-%d %H:%M:%S')"
    fi
    
    git commit -m "$commit_msg"
    echo "✅ Commit criado!"
else
    echo "ℹ️  Nenhuma mudança detectada"
fi

echo ""
echo "🔍 Verificando repositório remoto..."

# Verificar se há remote configurado
if git remote | grep -q 'origin'; then
    echo "✅ Repositório remoto encontrado!"
    echo ""
    echo "📤 Fazendo push para o repositório..."
    
    # Obter branch atual
    current_branch=$(git branch --show-current)
    
    git push origin $current_branch
    
    if [ $? -eq 0 ]; then
        echo ""
        echo "✅ Deploy enviado com sucesso!"
        echo "🌐 A Vercel vai detectar automaticamente e fazer o deploy"
        echo "📊 Acompanhe em: https://vercel.com/dashboard"
    else
        echo ""
        echo "❌ Erro ao fazer push"
        echo "💡 Verifique suas credenciais Git"
    fi
else
    echo "⚠️  Nenhum repositório remoto configurado!"
    echo ""
    echo "📋 Para configurar, execute:"
    echo "   git remote add origin https://github.com/SEU_USUARIO/steck-gestao.git"
    echo "   git push -u origin main"
    echo ""
    echo "Ou use o deploy direto via Vercel CLI:"
    echo "   npx vercel --prod"
fi

echo ""
echo "✨ Processo finalizado!"
