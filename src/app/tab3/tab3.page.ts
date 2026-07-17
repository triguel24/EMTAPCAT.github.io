import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardContent,
  IonButton, IonIcon, IonBadge, IonItem, IonLabel, IonList,
  IonToggle, IonInput, IonSpinner, IonNote
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { 
  personCircleOutline, logOutOutline, shieldOutline, personOutline,
  cloudOutline, cloudDoneOutline, cloudOfflineOutline, refreshOutline,
  saveOutline, keyOutline, documentOutline, alertCircleOutline,
  shieldHalfOutline, businessOutline
} from 'ionicons/icons';
import { AuthService } from '../services/auth.service';
import { FirebaseService, FirebaseConfig, ConnectionStatus } from '../services/firebase.service';

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  imports: [
    FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardContent,
    IonButton, IonIcon, IonBadge, IonItem, IonLabel, IonList,
    IonToggle, IonInput, IonSpinner, IonNote
  ]
})
export class Tab3Page {
  // Config form bindings
  firebaseConfig: FirebaseConfig = {
    enabled: true,
    bucketName: '',
    fileName: '',
    apiKey: ''
  };

  // UI state
  isTestingConnection = false;
  testResultSuccess: boolean | null = null;
  testResultMessage = '';

  constructor(
    private authService: AuthService,
    private firebaseService: FirebaseService,
    private router: Router
  ) {
    addIcons({ 
      personCircleOutline, logOutOutline, shieldOutline, personOutline,
      cloudOutline, cloudDoneOutline, cloudOfflineOutline, refreshOutline,
      saveOutline, keyOutline, documentOutline, alertCircleOutline,
      shieldHalfOutline, businessOutline
    });
    
    // Load current config into form
    this.firebaseConfig = { ...this.firebaseService.config };
  }

  ionViewWillEnter() {
    if (!this.authService.currentUser) {
      this.router.navigateByUrl('/login');
    } else {
      // Reload config just in case
      this.firebaseConfig = { ...this.firebaseService.config };
      this.testResultSuccess = null;
      this.testResultMessage = '';
    }
  }

  get user() {
    return this.authService.currentUser;
  }

  get connectionStatus(): ConnectionStatus {
    return this.firebaseService.connectionStatus;
  }

  async testConnection() {
    this.isTestingConnection = true;
    this.testResultSuccess = null;
    this.testResultMessage = '';

    try {
      const res = await this.firebaseService.testConnection(this.firebaseConfig);
      this.testResultSuccess = res.success;
      this.testResultMessage = res.message;
    } catch (err: any) {
      this.testResultSuccess = false;
      this.testResultMessage = err.message || 'Error inesperado.';
    } finally {
      this.isTestingConnection = false;
    }
  }

  saveConfig() {
    this.firebaseService.saveConfig(this.firebaseConfig);
    // Trigger sync if enabled to download the database files
    if (this.firebaseConfig.enabled) {
      this.authService.syncWithFirebase().catch(err => {
        console.error('Error syncing after config change:', err);
      });
    }
  }

  logout() {
    this.authService.logout();
    this.router.navigateByUrl('/login');
  }
}

