import { Component, EnvironmentInjector, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { cube, people, person } from 'ionicons/icons';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-tabs',
  templateUrl: 'tabs.page.html',
  styleUrls: ['tabs.page.scss'],
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel],
})
export class TabsPage implements OnInit {
  public environmentInjector = inject(EnvironmentInjector);

  constructor(
    private authService: AuthService,
    private router: Router
  ) {
    addIcons({ cube, people, person });
  }

  ngOnInit() {
    this.checkAuth();
  }

  ionViewWillEnter() {
    this.checkAuth();
  }

  private checkAuth() {
    if (!this.authService.currentUser) {
      this.router.navigateByUrl('/login');
    }
  }

  get isAdmin(): boolean {
    return this.authService.currentUser?.role === 'administrador';
  }
}
