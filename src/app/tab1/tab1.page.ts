import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonGrid, IonRow, IonCol,
  IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent,
  IonSearchbar, IonFab, IonFabButton, IonIcon, IonModal, IonButton, IonButtons,
  IonItem, IonLabel, IonInput, IonTextarea, IonSelect, IonSelectOption, IonBadge, IonChip, IonText,
  IonSpinner
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { add, search, close, filterOutline, cubeOutline, pricetagOutline, barcodeOutline, documentTextOutline, bookmarkOutline, buildOutline, createOutline, trashOutline, refreshOutline, alertCircleOutline } from 'ionicons/icons';
import { AuthService } from '../services/auth.service';
import { FirebaseService } from '../services/firebase.service';

interface Product {
  id: string;
  name: string;
  code: string;
  category: string;
  imageUrl: string;
  price?: number;
  description: string;
  reference?: string;
  compatibility?: string;
}

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  imports: [
    FormsModule,
    DecimalPipe,
    IonHeader, IonToolbar, IonTitle, IonContent, IonGrid, IonRow, IonCol,
    IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent,
    IonSearchbar, IonFab, IonFabButton, IonIcon, IonModal, IonButton, IonButtons,
    IonItem, IonLabel, IonInput, IonTextarea, IonSelect, IonSelectOption, IonBadge, IonChip, IonText,
    IonSpinner
  ],
})
export class Tab1Page {
  searchQuery: string = '';
  selectedCategory: string = 'Todos';
  categories: string[] = ['Todos', 'Herramientas', 'Equipos', 'Seguridad', 'Otros'];
  products: Product[] = [];

  private productsKey = 'emtapeca_products';

  // Loading and Error States
  isLoading = false;
  hasLoadError = false;

  // Modals state
  isAddModalOpen = false;
  isDetailModalOpen = false;
  selectedProduct: Product | null = null;
  isEditing = false;
  editingProductId: string | null = null;

  // New product form
  newProduct: Partial<Product> = {
    name: '',
    code: '',
    category: 'Herramientas',
    imageUrl: '',
    price: 0,
    description: '',
    reference: '',
    compatibility: ''
  };

  // Category editing state
  isCreatingNewCategory = false;
  customCategoryName = '';

  constructor(
    private authService: AuthService,
    private firebaseService: FirebaseService,
    private router: Router
  ) {
    const defaultProducts: Product[] = [
      {
        id: '1',
        name: 'Taladro Percutor Inalámbrico 20V',
        code: 'TL-20V-PRO',
        category: 'Herramientas',
        imageUrl: 'assets/images/drill.png',
        price: 149.99,
        description: 'Taladro percutor inalámbrico de alto rendimiento de 20V. Ideal para perforaciones en concreto, madera y metal, con mandril de 13mm y luz LED integrada para máxima visibilidad.',
        reference: 'REF-TL-20',
        compatibility: 'Universal para mechas de hasta 13mm'
      },
      {
        id: '2',
        name: 'Generador Eléctrico Portátil 3500W',
        code: 'GE-3500W',
        category: 'Equipos',
        imageUrl: 'assets/images/generator.png',
        price: 499.99,
        description: 'Generador eléctrico portátil a gasolina con potencia máxima de 3500W. Equipado con motor de 4 tiempos, arranque manual y tomacorrientes protegidos, ideal para respaldo energético o trabajos en exteriores.',
        reference: 'REF-GE-35',
        compatibility: 'Equipos eléctricos monofásicos'
      },
      {
        id: '3',
        name: 'Casco de Seguridad Industrial Clase E',
        code: 'CS-CLS-E-YE',
        category: 'Seguridad',
        imageUrl: 'assets/images/helmet.png',
        price: 19.50,
        description: 'Casco de protección industrial dieléctrico de alta resistencia, fabricado en polietileno de alta densidad. Cuenta con suspensión de 4 puntos ajustable y banda sudadera lavable.',
        reference: 'REF-CS-E',
        compatibility: 'Uso general en construcción e industria'
      },
      {
        id: '4',
        name: 'Guantes de Cuero Reforzados',
        code: 'GT-CR-RE-PRO',
        category: 'Seguridad',
        imageUrl: 'assets/images/gloves.png',
        price: 12.99,
        description: 'Guantes de cuero de carnaza reforzados para trabajos pesados. Alta resistencia a la abrasión y pinchaduras, con forro interno suave y costuras reforzadas con hilo Kevlar.',
        reference: 'REF-GT-CR',
        compatibility: 'Soldadura, metalurgia y carga pesada'
      }
    ];

    // Initial cache loading
    const storedProducts = localStorage.getItem(this.productsKey);
    if (storedProducts) {
      this.products = JSON.parse(storedProducts);
      this.products.forEach(p => {
        if (!this.categories.includes(p.category)) {
          this.categories.push(p.category);
        }
      });
    } else {
      this.products = defaultProducts;
      localStorage.setItem(this.productsKey, JSON.stringify(defaultProducts));
    }

    addIcons({
      add,
      search,
      close,
      filterOutline,
      cubeOutline,
      pricetagOutline,
      barcodeOutline,
      documentTextOutline,
      bookmarkOutline,
      buildOutline,
      createOutline,
      trashOutline,
      refreshOutline,
      alertCircleOutline
    });
  }

  ionViewWillEnter() {
    if (!this.authService.currentUser) {
      this.router.navigateByUrl('/login');
    } else {
      this.loadCatalog();
    }
  }

  async loadCatalog() {
    this.isLoading = true;
    this.hasLoadError = false;

    if (!this.firebaseService.config.enabled) {
      this.hasLoadError = true;
      this.isLoading = false;
      return;
    }

    try {
      const data = await this.firebaseService.pullData();
      if (data && data.products) {
        this.products = data.products;
        localStorage.setItem(this.productsKey, JSON.stringify(this.products));
        
        // Rebuild categories list
        this.categories = ['Todos', 'Herramientas', 'Equipos', 'Seguridad', 'Otros'];
        this.products.forEach(p => {
          if (!this.categories.includes(p.category)) {
            this.categories.push(p.category);
          }
        });
      }
      this.hasLoadError = false;
    } catch (error) {
      console.error('Error al descargar catálogo de Firebase:', error);
      this.hasLoadError = true;
    } finally {
      this.isLoading = false;
    }
  }

  async syncPushToFirebase() {
    try {
      const users = JSON.parse(localStorage.getItem('emtapeca_users') || '[]');
      const extraUsers = users.filter(
        (u: any) => u.username.toLowerCase() !== 'admin' && u.username.toLowerCase() !== 'user'
      );
      await this.firebaseService.pushData(this.products, extraUsers);
    } catch (error) {
      console.error('Error al sincronizar con Firebase:', error);
    }
  }

  get isAdmin(): boolean {
    return this.authService.currentUser?.role === 'administrador';
  }

  get filteredProducts(): Product[] {
    return this.products.filter(product => {
      const matchesSearch =
        product.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        product.code.toLowerCase().includes(this.searchQuery.toLowerCase());
      const matchesCategory =
        this.selectedCategory === 'Todos' || product.category === this.selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }

  selectCategory(category: string) {
    this.selectedCategory = category;
  }

  openDetailModal(product: Product) {
    this.selectedProduct = product;
    this.isDetailModalOpen = true;
  }

  closeDetailModal() {
    this.isDetailModalOpen = false;
    this.selectedProduct = null;
  }

  openAddModal() {
    if (this.isAdmin) {
      this.isEditing = false;
      this.editingProductId = null;
      this.isAddModalOpen = true;
    }
  }

  openEditModal(product: Product) {
    if (this.isAdmin) {
      this.isEditing = true;
      this.editingProductId = product.id;
      this.newProduct = { ...product };
      this.isCreatingNewCategory = false;
      this.customCategoryName = '';
      this.isAddModalOpen = true;
      this.isDetailModalOpen = false;
    }
  }

  deleteProduct(productId: string) {
    if (this.isAdmin) {
      this.products = this.products.filter(p => p.id !== productId);
      localStorage.setItem(this.productsKey, JSON.stringify(this.products));
      
      if (this.firebaseService.config.enabled) {
        this.syncPushToFirebase();
      }
      
      this.closeDetailModal();
    }
  }

  closeAddModal() {
    this.isAddModalOpen = false;
    this.isEditing = false;
    this.editingProductId = null;
    this.isCreatingNewCategory = false;
    this.customCategoryName = '';
    this.newProduct = {
      name: '',
      code: '',
      category: 'Herramientas',
      imageUrl: '',
      price: 0,
      description: '',
      reference: '',
      compatibility: ''
    };
  }

  onCategoryChange(event: any) {
    this.isCreatingNewCategory = event.detail.value === 'NEW_CATEGORY';
    if (!this.isCreatingNewCategory) {
      this.customCategoryName = '';
    }
  }

  saveProduct() {
    if (!this.isAdmin || !this.newProduct.name || !this.newProduct.code || !this.newProduct.description) {
      return;
    }

    let finalCategory = this.newProduct.category || 'Otros';
    if (this.isCreatingNewCategory && this.customCategoryName.trim()) {
      finalCategory = this.customCategoryName.trim();
      finalCategory = finalCategory.charAt(0).toUpperCase() + finalCategory.slice(1);
      if (!this.categories.includes(finalCategory)) {
        this.categories.push(finalCategory);
      }
    }

    const defaultImage = 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?q=80&w=400&auto=format&fit=crop';

    if (this.isEditing && this.editingProductId) {
      const index = this.products.findIndex(p => p.id === this.editingProductId);
      if (index !== -1) {
        this.products[index] = {
          ...this.products[index],
          name: this.newProduct.name,
          code: this.newProduct.code.toUpperCase(),
          category: finalCategory,
          imageUrl: this.newProduct.imageUrl || defaultImage,
          price: this.newProduct.price || 0,
          description: this.newProduct.description,
          reference: this.newProduct.reference || '',
          compatibility: this.newProduct.compatibility || ''
        };
      }
    } else {
      const productToAdd: Product = {
        id: (this.products.length + 1).toString(),
        name: this.newProduct.name,
        code: this.newProduct.code.toUpperCase(),
        category: finalCategory,
        imageUrl: this.newProduct.imageUrl || defaultImage,
        price: this.newProduct.price || 0,
        description: this.newProduct.description,
        reference: this.newProduct.reference || '',
        compatibility: this.newProduct.compatibility || ''
      };
      this.products.push(productToAdd);
    }

    localStorage.setItem(this.productsKey, JSON.stringify(this.products));
    
    if (this.firebaseService.config.enabled) {
      this.syncPushToFirebase();
    }
    
    this.closeAddModal();
  }
}

