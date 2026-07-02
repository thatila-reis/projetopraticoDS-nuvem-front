import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DataService } from '../../data.service';
import { dataServiceStub } from '../../testing/data-service.stub';

import { Visitantes } from './visitantes';

describe('Visitantes', () => {
  let component: Visitantes;
  let fixture: ComponentFixture<Visitantes>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Visitantes],
      providers: [provideRouter([]), { provide: DataService, useValue: dataServiceStub }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Visitantes);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
