Rails.application.routes.draw do
  # Define your application routes per the DSL in https://guides.rubyonrails.org/routing.html

  # Reveal health status on /up that works for load balancer and uptime monitors
  get "up" => "rails/health#show", as: :rails_health_check

  # Defines the root path route ("/")
  root "timer#index"
end
