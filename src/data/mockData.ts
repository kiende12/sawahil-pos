import { Product, Transaction, User, Supplier, RestockOrder } from '../types';

// Import the mock suppliers for use in other components
export const mockProducts: Product[] = [
  {
    id: '1',
    name: 'Johnnie Walker Black Label',
    brand: 'Johnnie Walker',
    category: 'Whiskey',
    size: '750ml',
    sku: 'JW001',
    barcode: '5000267014135',
    price: 2850,
    costPrice: 2200,
    stock: 12,
    minStock: 5,
    alcoholContent: 40,
    isRestricted: true,
    vatPercentage: 16,
    image: 'https://images.pexels.com/photos/602750/pexels-photo-602750.jpeg?auto=compress&cs=tinysrgb&w=300'
  },
  {
    id: '2',
    name: 'Hennessy VS Cognac',
    brand: 'Hennessy',
    category: 'Cognac',
    size: '700ml',
    sku: 'HN001',
    barcode: '3245990620134',
    price: 4200,
    costPrice: 3400,
    stock: 8,
    minStock: 3,
    alcoholContent: 40,
    isRestricted: true,
    vatPercentage: 16,
    image: 'https://images.pexels.com/photos/1170599/pexels-photo-1170599.jpeg?auto=compress&cs=tinysrgb&w=300'
  },
  {
    id: '3',
    name: 'Grey Goose Vodka',
    brand: 'Grey Goose',
    category: 'Vodka',
    size: '1 Litre',
    sku: 'GG001',
    barcode: '3016570000106',
    price: 3800,
    costPrice: 3000,
    stock: 15,
    minStock: 8,
    alcoholContent: 40,
    isRestricted: true,
    vatPercentage: 16,
    image: 'https://images.pexels.com/photos/5947020/pexels-photo-5947020.jpeg?auto=compress&cs=tinysrgb&w=300'
  },
  {
    id: '4',
    name: 'Corona Extra Beer',
    brand: 'Corona',
    category: 'Beer',
    size: '6 Pack',
    sku: 'CR001',
    barcode: '7501064191909',
    price: 180,
    costPrice: 140,
    stock: 45,
    minStock: 20,
    alcoholContent: 4.5,
    isRestricted: true,
    vatPercentage: 0,
    image: 'https://images.pexels.com/photos/1552630/pexels-photo-1552630.jpeg?auto=compress&cs=tinysrgb&w=300'
  },
  {
    id: '5',
    name: 'Baileys Irish Cream',
    brand: 'Baileys',
    category: 'Liqueur',
    size: '700ml',
    sku: 'BY001',
    barcode: '5000289068987',
    price: 1850,
    costPrice: 1400,
    stock: 20,
    minStock: 10,
    alcoholContent: 17,
    isRestricted: true,
    vatPercentage: 8,
    image: 'https://images.pexels.com/photos/1170598/pexels-photo-1170598.jpeg?auto=compress&cs=tinysrgb&w=300'
  },
  {
    id: '6',
    name: 'Jack Daniels Old No.7',
    brand: 'Jack Daniels',
    category: 'Whiskey',
    size: '750ml',
    sku: 'JD001',
    barcode: '5099873088346',
    price: 2600,
    costPrice: 2000,
    stock: 3,
    minStock: 8,
    alcoholContent: 40,
    isRestricted: true,
    vatPercentage: 16,
    image: 'https://images.pexels.com/photos/602750/pexels-photo-602750.jpeg?auto=compress&cs=tinysrgb&w=300'
  },
  {
    id: '7',
    name: 'Absolut Vodka Original',
    brand: 'Absolut',
    category: 'Vodka',
    size: '1 Litre',
    sku: 'AB001',
    barcode: '7312040017041',
    price: 2200,
    costPrice: 1700,
    stock: 18,
    minStock: 12,
    alcoholContent: 40,
    isRestricted: true,
    vatPercentage: 16,
    image: 'https://images.pexels.com/photos/5947020/pexels-photo-5947020.jpeg?auto=compress&cs=tinysrgb&w=300'
  },
  {
    id: '8',
    name: 'Moet & Chandon Champagne',
    brand: 'Moet & Chandon',
    category: 'Champagne',
    size: '750ml',
    sku: 'MC001',
    barcode: '3185370001622',
    price: 5500,
    costPrice: 4500,
    stock: 6,
    minStock: 4,
    alcoholContent: 12,
    isRestricted: true,
    vatPercentage: 16,
    image: 'https://images.pexels.com/photos/1170599/pexels-photo-1170599.jpeg?auto=compress&cs=tinysrgb&w=300'
  }
];

export const mockTransactions: Transaction[] = [];

export const mockUsers: User[] = [
  {
    id: '550e8400-e29b-41d4-a716-446655440001',
    username: 'admin',
    email: 'admin@threedots.com',
    role: 'admin',
    firstName: 'John',
    lastName: 'Doe',
    isActive: true,
    createdAt: new Date('2024-01-01'),
    lastLogin: new Date(),
    authMethod: 'pin_code',
    pinCode: '19802000',
    pinAttempts: 0,
    pinCreatedAt: new Date(),
    pinExpiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 year
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440002',
    username: 'manager1',
    email: 'manager@threedots.com',
    role: 'manager',
    firstName: 'Jane',
    lastName: 'Smith',
    isActive: true,
    createdAt: new Date('2024-01-15'),
    lastLogin: new Date(Date.now() - 86400000),
    authMethod: 'role_selection'
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440003',
    username: 'cashier1',
    email: 'cashier@threedots.com',
    role: 'cashier',
    firstName: 'Mike',
    lastName: 'Johnson',
    isActive: true,
    createdAt: new Date('2024-02-01'),
    lastLogin: new Date(Date.now() - 3600000),
    authMethod: 'role_selection'
  }
];

export const mockSuppliers: Supplier[] = [
  {
    id: '550e8400-e29b-41d4-a716-446655440010',
    name: 'Premium Spirits Ltd',
    contactPerson: 'David Wilson',
    email: 'david@premiumspirits.co.ke',
    phone: '+254712345678',
    address: 'Industrial Area, Nairobi, Kenya',
    products: ['1', '2', '3'], // Johnnie Walker, Hennessy, Grey Goose
    isActive: true,
    createdAt: new Date('2024-01-01'),
    notes: 'Premium liquor supplier with excellent delivery times'
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440011',
    name: 'East Africa Beverages',
    contactPerson: 'Sarah Kimani',
    email: 'sarah@eabeverages.com',
    phone: '+254723456789',
    address: 'Mombasa Road, Nairobi, Kenya',
    products: ['4', '5'], // Corona, Baileys
    isActive: true,
    createdAt: new Date('2024-01-15'),
    notes: 'Reliable beer and liqueur supplier'
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440012',
    name: 'Global Wine & Spirits',
    contactPerson: 'Michael Ochieng',
    email: 'michael@globalwine.co.ke',
    phone: '+254734567890',
    address: 'Westlands, Nairobi, Kenya',
    products: ['6', '7', '8'], // Jack Daniels, Absolut, Moet
    isActive: true,
    createdAt: new Date('2024-02-01'),
    notes: 'International brands specialist'
  }
];

export const mockRestockOrders: RestockOrder[] = [
  {
    id: 'ORDER001',
    supplierId: '550e8400-e29b-41d4-a716-446655440010',
    items: [
      {
        productId: '1',
        quantity: 12,
        unitCost: 2200,
        totalCost: 26400
      },
      {
        productId: '2',
        quantity: 6,
        unitCost: 3400,
        totalCost: 20400
      }
    ],
    status: 'pending',
    orderDate: new Date('2024-12-20'),
    expectedDate: new Date('2024-12-25'),
    totalCost: 46800,
    notes: 'Christmas stock replenishment'
  },
  {
    id: 'ORDER002',
    supplierId: '550e8400-e29b-41d4-a716-446655440011',
    items: [
      {
        productId: '4',
        quantity: 24,
        unitCost: 140,
        totalCost: 3360
      }
    ],
    status: 'received',
    orderDate: new Date('2024-12-15'),
    expectedDate: new Date('2024-12-18'),
    receivedDate: new Date('2024-12-18'),
    totalCost: 3360,
    notes: 'Beer restock for weekend'
  }
];