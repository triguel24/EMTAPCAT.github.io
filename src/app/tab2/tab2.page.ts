import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonGrid, IonRow, IonCol,
  IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonItem, IonLabel,
  IonInput, IonButton, IonIcon, IonList, IonBadge, IonText, IonSelect, IonSelectOption
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { personAddOutline, peopleOutline, shieldHalfOutline, alertCircleOutline, personOutline } from 'ionicons/icons';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  imports: [
    FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonGrid, IonRow, IonCol,
    IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonItem, IonLabel,
    IonInput, IonButton, IonIcon, IonList, IonBadge, IonText, IonSelect, IonSelectOption
  ]
})
export class Tab2Page {
  newUsername = '';
  newName = '';
  newPassword = '';
  newRole: 'normal' | 'administrador' = 'normal';
  
  successMessage = '';
  errorMessage = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) {
    addIcons({ personAddOutline, peopleOutline, shieldHalfOutline, alertCircleOutline, personOutline });
  }

  ionViewWillEnter() {
    // Redirection if not authenticated or if user is normal
    if (!this.authService.currentUser) {
      this.router.navigateByUrl('/login');
    } else if (this.authService.currentUser.role !== 'administrador') {
      this.router.navigateByUrl('/tabs/tab1');
    }
    
    // Clear inputs
    this.successMessage = '';
    this.errorMessage = '';
    this.newPassword = '';
  }

  get users() {
    return this.authService.getUsers();
  }

  createUser() {
    this.successMessage = '';
    this.errorMessage = '';

    if (!this.newUsername.trim() || !this.newName.trim() || !this.newPassword.trim()) {
      this.errorMessage = 'Por favor, completa todos los campos obligatorios.';
      return;
    }

    const cleanUsername = this.newUsername.trim().toLowerCase();
    const success = this.authService.addUser(cleanUsername, this.newName.trim(), this.newRole, this.newPassword.trim());

    if (success) {
      this.successMessage = `Usuario "${cleanUsername}" registrado correctamente.`;
      this.newUsername = '';
      this.newName = '';
      this.newPassword = '';
      this.newRole = 'normal';
    } else {
      this.errorMessage = 'El nombre de usuario ya existe en el sistema.';
    }
  }
}
