using Base.Interfaces;
using Base.Models;
using BaseApi.Services;

namespace DemoAdm.Services
{
    public class MyBaseUserSvc : IBaseUserSvc
    {
        //get base user info
        public BaseUserDto GetData()
        {
            return _Http.CookieToBr();
        }
    }
}
