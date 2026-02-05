import { Task, Product, User, FileItem, Role, Page } from '../types';
import { supabase } from './supabase';

const today = new Date();
const formatDate = (date: Date) => date.toISOString().split('T')[0];

const yesterday = new Date(today);
yesterday.setDate(yesterday.getDate() - 1);

const tomorrow = new Date(today);
tomorrow.setDate(tomorrow.getDate() + 1);

const nextWeek = new Date(today);
nextWeek.setDate(nextWeek.getDate() + 5);

export const mockTasks: Task[] = [
  {
    id: 'STK-402',
    title: 'Revisar contrato de fornecedores',
    department: 'Compras',
    priority: 'Alta',
    status: 'Pendente',
    date: formatDate(yesterday),
    displayDate: 'Ontem',
    assignee: ['Roberto'],
    observation: 'Verificar cláusula de renovação automática.',
    progress: 30,
    checklist: { completed: 3, total: 10 }
  },
  {
    id: 'STK-405',
    title: 'Atualizar documentação da API',
    department: 'TI',
    priority: 'Média',
    status: 'Em Andamento',
    date: formatDate(today),
    displayDate: 'Hoje',
    assignee: ['Ana', 'Carlos'],
    observation: 'Focar nos endpoints de autenticação.',
    progress: 65,
    checklist: { completed: 6, total: 8 }
  },
  {
    id: 'STK-410',
    title: 'Reunião de alinhamento mensal',
    department: 'Geral',
    priority: 'Baixa',
    status: 'Pendente',
    date: formatDate(nextWeek),
    displayDate: '25 Out',
    assignee: ['Todos'],
    observation: 'Preparar slides de resultados.',
    progress: 0,
    checklist: { completed: 0, total: 5 }
  },
  {
    id: 'STK-398',
    title: 'Validar nota fiscal #9921',
    department: 'Financeiro',
    priority: 'Alta',
    status: 'Concluída',
    date: '2023-10-20',
    displayDate: '20 Out',
    assignee: ['Roberto'],
    observation: 'NF enviada para contabilidade.',
    progress: 100,
    checklist: { completed: 4, total: 4 }
  },
  {
    id: 'STK-551',
    title: 'Manutenção Preventiva Setor B',
    department: 'Manutenção',
    priority: 'Crítica',
    status: 'Pendente',
    date: formatDate(tomorrow),
    displayDate: 'Amanhã',
    assignee: ['Carlos', 'Roberto'],
    observation: 'Parada programada da máquina 3.',
    progress: 10,
    checklist: { completed: 1, total: 12 }
  },
];

export const mockProducts: Product[] = [
  { sku: 'STK-1029', name: 'Disjuntor Din Monopolar 10A Curva C', price: 12.50, category: 'Elétrica', status: 'Ativo', image: 'https://picsum.photos/id/1/50/50', url: '#' },
  { sku: 'STK-4432', name: 'Plugue Industrial 2P+T 16A 220V', price: 28.90, category: 'Industrial', status: 'Ativo', image: 'https://picsum.photos/id/2/50/50', url: '#' },
  { sku: 'STK-8812', name: 'Interruptor Simples 10A Branco', price: 8.15, category: 'Residencial', status: 'Inativo', image: 'https://picsum.photos/id/3/50/50', url: '#' },
  { sku: 'STK-5590', name: 'Quadro de Distribuição 12 Disjuntores', price: 85.00, category: 'Elétrica', status: 'Ativo', image: 'https://picsum.photos/id/4/50/50', url: '#' },
];

export const mockUsers: User[] = [
  { id: '1', name: 'Roberto Silva', email: 'roberto.silva@steck.com.br', role: Role.SUPER_ADMIN, avatar: 'RS', status: 'Ativo' },
  { id: '2', name: 'Ana Costa', email: 'ana.costa@steck.com.br', role: Role.GESTOR, avatar: 'AC', status: 'Ativo' },
  { id: '3', name: 'Carlos Souza', email: 'carlos.souza@steck.com.br', role: Role.ADMIN, avatar: 'CS', status: 'Ativo' },
];

export const mockFiles: FileItem[] = [
  // Manuais e Fichas Técnicas
  { id: '1', name: 'Manual_Tecnico_Disjuntores.pdf', type: 'pdf', size: '4.2 MB', date: '15/10/2023', category: 'Manuais e Fichas Técnicas', subCategory: 'Técnico', url: '#', thumbnail: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?q=80&w=400&h=300&auto=format&fit=crop', metadata: '48 páginas' },
  { id: '6', name: 'Especificacao_Plugues.pdf', type: 'pdf', size: '2.1 MB', date: '18/10/2023', category: 'Manuais e Fichas Técnicas', subCategory: 'Industrial', url: '#' },

  // Banners
  { id: '3', name: 'Banner_Home_Promo_Black.png', type: 'image', size: '3.2 MB', date: '05/09/2023', category: 'Banners', subCategory: 'Web', url: '#', thumbnail: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?q=80&w=400&h=300&auto=format&fit=crop', metadata: '1920x600 px' },

  // Assets Campanhas
  { id: '11', name: 'Campanha_Verao_Moodboard.jpg', type: 'image', size: '8.4 MB', date: '12/10/2023', category: 'Assets Campanhas', subCategory: 'Marketing', url: '#', thumbnail: 'https://images.unsplash.com/photo-1558444479-c8f01052478d?q=80&w=400&h=300&auto=format&fit=crop', metadata: '4500x3000 px' },

  // Catálogo
  { id: '12', name: 'Catalogo_Geral_Steck_2024.pdf', type: 'pdf', size: '15.2 MB', date: '14/10/2023', category: 'Catálogo', subCategory: 'Completo', url: '#', thumbnail: 'https://images.unsplash.com/photo-1558002038-1055907df827?q=80&w=400&h=300&auto=format&fit=crop', metadata: '256 páginas' },

  // Amazon
  { id: '20', name: 'Product_Hero_Amazon_1.jpg', type: 'image', size: '1.5 MB', date: '20/10/2023', category: 'Amazon', subCategory: 'Listagem', url: '#', metadata: '1000x1000 px' },

  // Steck (General)
  { id: '2', name: 'Apresentacao_Corporativa_Steck.pdf', type: 'pdf', size: '12.5 MB', date: '20/10/2023', category: 'Steck', url: '#', metadata: '12 slides' },
];

export const defaultPermissions: Record<string, Record<Page, boolean>> = {
  [Role.ADMIN]: {
    [Page.DASHBOARD]: true, [Page.TASKS]: true, [Page.CREATE_TASK]: true, [Page.MASTER_DATA]: true,
    [Page.COMPETITORS]: true, [Page.DRIVE]: true, [Page.USERS]: true, [Page.SETTINGS]: true, [Page.LOGIN]: false,
    [Page.URL_SHORTENER]: true
  },
  [Role.GESTOR]: {
    [Page.DASHBOARD]: true, [Page.TASKS]: true, [Page.CREATE_TASK]: true, [Page.MASTER_DATA]: true,
    [Page.COMPETITORS]: true, [Page.DRIVE]: true, [Page.USERS]: false, [Page.SETTINGS]: true, [Page.LOGIN]: false,
    [Page.URL_SHORTENER]: true
  },
  [Role.MEMBRO]: {
    [Page.DASHBOARD]: true, [Page.TASKS]: true, [Page.CREATE_TASK]: true, [Page.MASTER_DATA]: false,
    [Page.COMPETITORS]: false, [Page.DRIVE]: true, [Page.USERS]: false, [Page.SETTINGS]: false, [Page.LOGIN]: false,
    [Page.URL_SHORTENER]: false
  },
  [Role.PARCEIRO]: {
    [Page.DASHBOARD]: false, [Page.TASKS]: true, [Page.CREATE_TASK]: false, [Page.MASTER_DATA]: false,
    [Page.COMPETITORS]: false, [Page.DRIVE]: true, [Page.USERS]: false, [Page.SETTINGS]: false, [Page.LOGIN]: false,
    [Page.URL_SHORTENER]: false
  }
};

export const fetchSteckProduct = async (sku: string): Promise<Product | null> => {
  const normalizedSku = sku.trim();

  // 1. First try direct SKU match
  let { data, error } = await supabase
    .from('steck_products')
    .select('*')
    .or(`sku.ilike.${normalizedSku},ean.eq.${normalizedSku}`)
    .limit(1)
    .maybeSingle();

  // 2. If not found, try searching by external mappings
  if (!data) {
    const { data: mapping } = await supabase
      .from('product_site_mappings')
      .select('sku')
      .eq('external_identifier', normalizedSku)
      .limit(1)
      .maybeSingle();

    if (mapping) {
      const { data: mappedProduct } = await supabase
        .from('steck_products')
        .select('*')
        .eq('sku', mapping.sku)
        .limit(1)
        .maybeSingle();
      data = mappedProduct;
    }
  }

  if (error || !data) {
    return null;
  }

  return {
    sku: data.sku,
    name: data.name,
    price: data.price,
    category: data.category || 'Geral',
    status: 'Ativo',
    image: data.image_url,
    url: data.url || '#',
    price_andra: data.price_andra,
    price_santil: data.price_santil,
    url_andra: `https://www.andra.com.br/buscar?q=${data.sku}`,
    url_santil: `https://www.santil.com.br/catalogsearch/result/?q=${data.sku}`
  };
};

export const syncSteckCatalog = async (onProgress: (message: string) => void): Promise<void> => {
  let from = 0;
  const toStep = 49;
  let hasMore = true;

  while (hasMore) {
    const to = from + toStep;
    onProgress(`Buscando produtos ${from + 1} a ${to + 1}...`);

    try {
      // Use the proxy path configured in vite.config.ts
      const response = await fetch(`/api/steck/api/catalog_system/pub/products/search?_from=${from}&_to=${to}`);

      if (!response.ok) {
        throw new Error(`Erro API: ${response.status}`);
      }

      const products = await response.json();

      if (!products || !Array.isArray(products) || products.length === 0) {
        hasMore = false;
        break;
      }

      onProgress(`Processando ${products.length} produtos...`);

      const upsertData: any[] = [];

      products.forEach((product: any) => {
        if (!product.items) return;

        product.items.forEach((item: any) => {
          // Iterate ALL sellers
          if (item.sellers) {
            item.sellers.forEach((seller: any) => {
              const price = seller.commertialOffer?.Price || 0;
              // Skip if no price or invalid
              if (price <= 0) return;

              const image = item.images?.[0]?.imageUrl || '';
              const sellerName = seller.sellerName || 'Steck';

              // Clean category (VTEX returns /Cat/Sub/...)
              let category = 'Geral';
              if (product.categories && product.categories.length > 0) {
                const catParts = product.categories[0].split('/').filter((c: string) => c);
                category = catParts[catParts.length - 1] || 'Geral';
              }

              upsertData.push({
                sku: item.itemId, // Using VTEX Item ID as Unique Identifier
                name: product.productName,
                description: product.description || '',
                price: price,
                image_url: image,
                url: product.link,
                category: category,
                seller_name: sellerName,
                updated_at: new Date().toISOString()
              });
            });
          }
        });
      });

      if (upsertData.length > 0) {
        // Perform upsert on constraints (sku, seller_name) logic handled by Supabase if PK is set correctly
        const { error } = await supabase.from('steck_products').upsert(upsertData, { onConflict: 'sku,seller_name' });
        if (error) {
          console.error('Erro ao salvar no Supabase:', error);
          onProgress(`Erro ao salvar lote: ${error.message}`);
        } else {
          onProgress(`${upsertData.length} Ofertas salvas/atualizadas.`);
        }
      }

      from += toStep + 1;

      // Safety limit removed to allow full catalog sync
      // if (from >= 1000) { ... }

    } catch (error) {
      console.error('Erro na sincronização:', error);
      onProgress('Erro ao conectar com a API da Steck.');
      hasMore = false;
    }
  }

  onProgress('Sincronização concluída!');
};

export const getStoredProducts = async (page: number = 1, limit: number = 50): Promise<any[]> => {
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  // We order by SKU then seller to keep them grouped
  const { data, error } = await supabase
    .from('steck_products')
    .select('*')
    .order('updated_at', { ascending: false })
    .range(from, to);

  if (error) {
    console.error('Erro ao buscar produtos:', error);
    return [];
  }

  return data || [];
};

export const getAllStoredProducts = async (): Promise<any[]> => {
  let allData: any[] = [];
  let page = 0;
  const limit = 1000;
  let hasMore = true;

  while (hasMore) {
    const { data, error } = await supabase
      .from('steck_products')
      .select('*')
      .order('sku', { ascending: true })
      .range(page * limit, (page + 1) * limit - 1);

    if (error) {
      console.error('Erro ao buscar todos produtos:', error);
      break;
    }

    if (data && data.length > 0) {
      allData = [...allData, ...data];
      if (data.length < limit) hasMore = false;
      page++;
    } else {
      hasMore = false;
    }
  }
  return allData;
};

export const getMonitoredSkuCount = async (): Promise<number> => {
  const { count, error } = await supabase
    .from('steck_products')
    .select('sku', { count: 'exact', head: true });

  if (error) {
    console.error('Erro ao contar SKUs:', error);
    return 0;
  }
  return count || 0;
};

export interface MarketStats {
  total: number;
  winning: number; // We are cheaper than average competitors
  losing: number;  // We are more expensive than at least one competitor
  avgDiff: number;
}

export const getMarketStats = async (): Promise<MarketStats> => {
  const { data, error } = await supabase
    .from('steck_products')
    .select('price, price_andra, price_santil');

  if (error || !data) {
    return { total: 0, winning: 0, losing: 0, avgDiff: 0 };
  }

  let winning = 0;
  let losing = 0;
  let totalDiff = 0;
  let countWithComp = 0;

  data.forEach(p => {
    const prices = [p.price_andra, p.price_santil].filter(pr => pr !== null && pr > 0) as number[];
    if (prices.length > 0) {
      countWithComp++;
      const minComp = Math.min(...prices);
      const avgComp = prices.reduce((a, b) => a + b, 0) / prices.length;

      if (p.price <= minComp) {
        winning++;
      } else {
        losing++;
      }

      const diff = ((avgComp - p.price) / p.price) * 100;
      totalDiff += diff;
    }
  });

  return {
    total: data.length,
    winning,
    losing,
    avgDiff: countWithComp > 0 ? totalDiff / countWithComp : 0
  };
};

export const comparePrices = async (onProgress: (message: string) => void): Promise<void> => {
  let page = 1;
  const batchSize = 50;
  let hasMore = true;
  let totalProcessed = 0;

  // First, get total count just for progress info if possible, or just run.
  const totalCount = await getMonitoredSkuCount();

  // Create a helper to extract price from HTML text
  const extractPrice = (text: string): number | null => {
    // Look for R$ ... pattern
    const match = text.match(/R\$\s*([\d\.,]+)/);
    if (match) {
      // Remove dots, replace comma with dot
      const clean = match[1].replace(/\./g, '').replace(',', '.');
      return parseFloat(clean);
    }
    return null;
  };

  while (hasMore) {
    const products = await getStoredProducts(page, batchSize);

    if (products.length === 0) {
      hasMore = false;
      break;
    }

    for (const product of products) {
      totalProcessed++;
      onProgress(`Monitorando ${totalProcessed}/${totalCount > 0 ? totalCount : '?'}: ${product.sku}...`);

      try {
        // Call the new Edge Function
        const { data: results, error } = await supabase.functions.invoke('market-scraper', {
          body: { sku: product.sku }
        });

        if (error) throw error;

        const priceAndra = results.andra.price;
        const priceSantil = results.santil.price;

        // Update Supabase with new results
        if (priceAndra || priceSantil) {
          await supabase
            .from('steck_products')
            .update({
              price_andra: priceAndra,
              price_santil: priceSantil,
              last_price_check: new Date().toISOString()
            })
            .match({ sku: product.sku, seller_name: product.seller_name });

          // Record History
          await supabase.from('steck_price_history').insert({
            sku: product.sku,
            seller_name: product.seller_name,
            price_steck: product.price,
            price_andra: priceAndra,
            price_santil: priceSantil,
            recorded_at: new Date().toISOString()
          });
        }
      } catch (err) {
        console.warn(`Erro no scraper para [${product.sku}]:`, err);
      }

      // Small delay to respect rate limits
      await new Promise(r => setTimeout(r, 100));
    }

    page++;
  }

  onProgress('Comparação de preços concluída via Server-Side!');
};

export const compareSingleProduct = async (sku: string, sellerName: string): Promise<any> => {
  try {
    const { data: results, error } = await supabase.functions.invoke('market-scraper', {
      body: { sku }
    });

    if (error) throw error;

    const priceAndra = results.andra.price;
    const priceSantil = results.santil.price;

    // Update Supabase
    const { data: updated, error: updateError } = await supabase
      .from('steck_products')
      .update({
        price_andra: priceAndra,
        price_santil: priceSantil,
        last_price_check: new Date().toISOString()
      })
      .match({ sku, seller_name: sellerName })
      .select()
      .single();

    if (updateError) throw updateError;

    return updated;
  } catch (err) {
    console.error(`Erro ao sincronizar produto individual [${sku}]:`, err);
    throw err;
  }
};

export const addAndSyncProduct = async (sku: string): Promise<Product | null> => {
  const normalizedSku = sku.trim();
  console.log(`[Deep Search] Buscando: ${normalizedSku}`);

  // 1. Try multiple search strategies on Steck API
  const searchStrategies = [
    `/api/steck/api/catalog_system/pub/products/search?fq=alternateIds_RefId:${normalizedSku}`,
    `/api/steck/api/catalog_system/pub/products/search?ft=${normalizedSku}`,
    `/api/steck/api/catalog_system/pub/products/search?fq=skuId:${normalizedSku}`
  ];

  try {
    let products: any[] = [];

    for (const url of searchStrategies) {
      console.log(`[Deep Search] Tentando URL: ${url}`);
      const response = await fetch(url);
      if (response.ok) {
        const results = await response.json();
        if (results && results.length > 0) {
          console.log(`[Deep Search] Sucesso na URL: ${url}. Encontrados ${results.length} produtos.`);
          products = results;
          break;
        }
      }
    }

    if (products.length === 0) {
      console.warn(`[Deep Search] Nenhum produto encontrado para ${normalizedSku}`);
      return null;
    }

    const product = products[0];
    // Find the exact item that matches the SKU or Reference ID
    const item = product.items?.find((i: any) => {
      const isSkuMatch = String(i.itemId) === normalizedSku;
      const isRefMatch = i.referenceId?.some((r: any) => r.Value === normalizedSku);
      return isSkuMatch || isRefMatch;
    }) || product.items?.[0];

    if (!item) {
      console.warn(`[Deep Search] Nenhum item encontrado dentro do produto para ${normalizedSku}`);
      return null;
    }

    const seller = item.sellers?.find((s: any) => s.sellerDefault) || item.sellers?.[0];
    const price = seller?.commertialOffer?.Price || 0;
    const image = item.images?.[0]?.imageUrl || '';

    let category = 'Geral';
    if (product.categories && product.categories.length > 0) {
      const catParts = product.categories[0].split('/').filter((c: string) => c);
      category = catParts[catParts.length - 1] || 'Geral';
    }

    const productData = {
      sku: item.itemId, // The technical SKU ID
      name: item.nameComplete || item.name || product.productName,
      price: price,
      image_url: image,
      url: product.link,
      category: category,
      seller_name: seller?.sellerName || 'Steck',
      updated_at: new Date().toISOString()
    };

    console.log(`[Deep Search] Salvando produto no banco:`, productData);

    // Save to DB
    const { data: savedData, error: saveError } = await supabase
      .from('steck_products')
      .upsert(productData, { onConflict: 'sku,seller_name' })
      .select()
      .single();

    if (saveError) throw saveError;

    // 3. Create a mapping for the friendly Reference ID if it's different from the technical SKU ID
    if (normalizedSku !== item.itemId) {
      console.log(`[Deep Search] Criando mapeamento: ${normalizedSku} -> ${item.itemId}`);
      await supabase.from('product_site_mappings').upsert({
        sku: item.itemId,
        site_name: 'steck_internal', // Special site name for internal mapping
        external_identifier: normalizedSku
      }, { onConflict: 'sku,site_name' });
    }

    // 2. Immediately trigger price comparison
    console.log(`[Deep Search] Disparando comparação de preços para ${savedData.sku}...`);
    await compareSingleProduct(savedData.sku, savedData.seller_name);

    // 4. Return the formatted Product object directly
    return {
      sku: savedData.sku,
      name: savedData.name,
      price: savedData.price,
      category: savedData.category || 'Geral',
      status: 'Ativo',
      image: savedData.image_url,
      url: savedData.url || '#',
      price_andra: savedData.price_andra,
      price_santil: savedData.price_santil,
      url_andra: `https://www.andra.com.br/buscar?q=${savedData.sku}`,
      url_santil: `https://www.santil.com.br/catalogsearch/result/?q=${savedData.sku}`
    };
  } catch (err) {
    console.error('[Deep Search] Erro fatal:', err);
    return null;
  }
};